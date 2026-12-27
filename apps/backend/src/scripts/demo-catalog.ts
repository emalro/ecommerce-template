import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createPriceListsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import { assignColorImages } from "../lib/color-images"
import { BRANDS, CATEGORIES, ORIGINAL_BRANDS, PRODUCTS, demoStock, slug } from "../lib/demo-catalog-data"

// Amplía el catálogo de la demo; se puede correr más de una vez:
// npx medusa exec ./src/scripts/demo-catalog.ts
export default async function demoCatalog({ container }: Pick<ExecArgs, "container">) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const all = async (entity: string, fields: string[]): Promise<any[]> =>
    (await query.graph({ entity, fields })).data

  const [[channel], [profile], [location]] = await Promise.all([
    all("sales_channel", ["id"]),
    all("shipping_profile", ["id"]),
    all("stock_location", ["id"]),
  ])
  const existing = await all("product", ["id", "handle", "collection.handle"])
  if (!channel || !profile || !location || !existing.some((p) => p.handle in ORIGINAL_BRANDS)) {
    logger.info("Esta base no tiene la tienda de demostración: no se cargó nada.")
    return
  }

  const brandIds = new Map((await all("product_collection", ["id", "handle"])).map((c) => [c.handle, c.id]))
  const missingBrands = Object.entries(BRANDS).filter(([handle]) => !brandIds.has(handle))
  if (missingBrands.length) {
    const { result } = await createCollectionsWorkflow(container).run({
      input: { collections: missingBrands.map(([handle, title]) => ({ handle, title })) },
    })
    result.forEach((c) => brandIds.set(c.handle, c.id))
  }

  const categoryIds = new Map((await all("product_category", ["id", "handle"])).map((c) => [c.handle, c.id]))
  // Primero las madres: las hijas necesitan su id.
  for (const children of [false, true]) {
    const missing = CATEGORIES.filter(([, handle, parent]) => !!parent === children && !categoryIds.has(handle))
    if (!missing.length) continue
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: {
        product_categories: missing.map(([name, handle, parent]) => ({
          name,
          handle,
          is_active: true,
          parent_category_id: parent ? categoryIds.get(parent) : undefined,
        })),
      },
    })
    result.forEach((c) => categoryIds.set(c.handle, c.id))
  }

  // Solo a los que siguen sin marca, para no pisar cambios del dueño.
  for (const product of existing) {
    const brand = ORIGINAL_BRANDS[product.handle]
    if (brand && (!product.collection || product.collection.handle === "destacados")) {
      await updateProductsWorkflow(container).run({
        input: { selector: { id: product.id }, update: { collection_id: brandIds.get(brand) } },
      })
    }
  }

  // "Todos los productos" lee un índice aparte, y este script termina antes de que
  // los eventos lo actualicen (las listas de precios ni siquiera emiten eventos).
  const reindex = () =>
    container
      .resolve(Modules.SEARCH)
      .reindex()
      .catch((error: Error) => logger.warn(`No se pudo actualizar el buscador: ${error.message}`))

  const handles = new Set(existing.map((p) => p.handle))
  const products = PRODUCTS.filter((p) => !handles.has(p.handle))
  if (!products.length) {
    await assignColorImages(container)
    await reindex()
    logger.info("El catálogo de demostración ya estaba cargado.")
    return
  }

  const url = `${process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"}/static`
  const parents = new Map(CATEGORIES.map(([, handle, parent]) => [handle, parent]))
  const { result: created } = await createProductsWorkflow(container).run({
    input: {
      products: products.map((p) => {
        const measures = { weight: p.weight, length: p.box[0], height: p.box[1], width: p.box[2] }
        const parent = parents.get(p.category)
        return {
          ...measures,
          title: p.title,
          handle: p.handle,
          description: `${p.title} de ${BRANDS[p.brand]}. Producto inventado para la tienda de demostración.`,
          // También en la categoría madre: la tienda filtra solo por asignación directa.
          category_ids: [p.category, ...(parent ? [parent] : [])].map((h) => categoryIds.get(h)!),
          collection_id: brandIds.get(p.brand),
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: profile.id,
          thumbnail: `${url}/${p.images[0]}`,
          images: p.images.map((image) => ({ url: `${url}/${image}` })),
          options: [
            { title: p.option, values: p.sizes },
            { title: "Color", values: p.colors },
          ],
          variants: p.sizes.flatMap((size) =>
            p.colors.map((color) => ({
              ...measures,
              title: `${size} / ${color}`,
              sku: `${p.handle}-${slug(size)}-${slug(color)}`.toUpperCase(),
              options: { [p.option]: size, Color: color },
              prices: [{ amount: p.price, currency_code: "ars" }],
            }))
          ),
          sales_channels: [{ id: channel.id }],
        }
      }),
    },
  })

  const newIds = new Set(created.map((p) => p.id))
  const variants = (await all("variant", ["id", "product_id", "product.handle", "inventory_items.inventory_item_id"]))
    .filter((v) => newIds.has(v.product_id))
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: variants.map((v, i) => ({
        location_id: location.id,
        inventory_item_id: v.inventory_items[0].inventory_item_id,
        stocked_quantity: demoStock(i),
      })),
    },
  })

  const off = new Map(products.filter((p) => p.off).map((p) => [p.handle, p]))
  await createPriceListsWorkflow(container).run({
    input: {
      price_lists_data: [
        {
          title: "Ofertas del catálogo de demostración",
          description: "Se puede borrar desde el panel",
          status: "active" as any,
          prices: variants
            .filter((v) => off.has(v.product.handle))
            .map((v) => {
              const p = off.get(v.product.handle)!
              return { variant_id: v.id, currency_code: "ars", amount: Math.round((p.price * (100 - p.off!)) / 100) }
            }),
        },
      ],
    },
  })
  await assignColorImages(container)
  await reindex()
  logger.info(`Catálogo de demostración: ${created.length} productos nuevos.`)
}
