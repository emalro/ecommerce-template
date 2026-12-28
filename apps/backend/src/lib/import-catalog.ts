import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  batchVariantImagesWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import { ImportProduct, isUrl, parseCatalog, plain } from "./bulk-import"
import { slug } from "./demo-catalog-data"

const same = (a: string, b: string) => plain(a) === plain(b)

async function all(container: MedusaContainer, entity: string, fields: string[], filters?: object): Promise<any[]> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  return (await query.graph({ entity, fields, filters })).data as any[]
}

export async function previewCatalog(container: MedusaContainer, csv: string, photoNames: string[]) {
  const parsed = parseCatalog(csv, photoNames)
  const handles = parsed.products.map((p) => p.handle)
  const existing = new Set(
    handles.length ? (await all(container, "product", ["handle"], { handle: handles })).map((p) => p.handle) : []
  )
  const products = parsed.products.filter((p) => !existing.has(p.handle))
  const categories = await all(container, "product_category", ["id", "name"])
  return {
    errors: parsed.errors,
    products,
    skipped: parsed.products.filter((p) => existing.has(p.handle)).map((p) => p.title),
    newCategories: [...new Set(products.map((p) => p.category))].filter(
      (name) => !categories.some((c) => same(c.name, name))
    ),
  }
}

export async function importCatalog(
  container: MedusaContainer,
  products: ImportProduct[],
  photos: Record<string, string>
) {
  if (!products.length) return 0
  const [[channel], [profile], [location]] = await Promise.all([
    all(container, "sales_channel", ["id"]),
    all(container, "shipping_profile", ["id"]),
    all(container, "stock_location", ["id"]),
  ])
  if (!channel || !profile || !location) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Falta el canal de venta, el perfil de envío o el depósito")
  }
  const urlOf = (photo: string) => {
    const url = isUrl(photo) ? photo : Object.entries(photos).find(([name]) => same(name, photo))?.[1]
    if (!url) throw new MedusaError(MedusaError.Types.INVALID_DATA, `Falta subir la foto "${photo}"`)
    return url
  }
  // Antes de crear nada: que todas las fotos tengan dirección.
  products.forEach((p) => Object.values(p.photos).flat().forEach(urlOf))

  const categories = await all(container, "product_category", ["id", "name", "parent_category_id"])
  const collections = await all(container, "product_collection", ["id", "title"])
  for (const name of new Set(products.map((p) => p.category))) {
    if (categories.some((c) => same(c.name, name))) continue
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: { product_categories: [{ name, is_active: true }] },
    })
    categories.push(result[0])
  }
  for (const title of new Set(products.map((p) => p.brand).filter(Boolean))) {
    if (collections.some((c) => same(c.title, title))) continue
    const { result } = await createCollectionsWorkflow(container).run({ input: { collections: [{ title }] } })
    collections.push(result[0])
  }

  const sku = (handle: string, size: string, color: string) =>
    [handle, size, color].filter(Boolean).map(slug).join("-").toUpperCase()

  const { result: created } = await createProductsWorkflow(container).run({
    input: {
      products: products.map((p) => {
        const category = categories.find((c) => same(c.name, p.category))
        const images = [...new Set(Object.values(p.photos).flat().map(urlOf))]
        const values = (key: "size" | "color") => [...new Set(p.variants.map((v) => v[key]).filter(Boolean))]
        const options = [
          { title: "Talle", values: values("size") },
          { title: "Color", values: values("color") },
        ].filter((o) => o.values.length)
        return {
          title: p.title,
          handle: p.handle,
          description: p.description || undefined,
          // También en la categoría madre: la tienda filtra solo por asignación directa.
          category_ids: [category.id, category.parent_category_id].filter(Boolean),
          collection_id: collections.find((c) => p.brand && same(c.title, p.brand))?.id,
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: profile.id,
          sales_channels: [{ id: channel.id }],
          thumbnail: images[0],
          images: images.map((url) => ({ url })),
          options: options.length ? options : [{ title: "Variante", values: ["Única"] }],
          variants: p.variants.map((v) => ({
            title: [v.size, v.color].filter(Boolean).join(" / ") || "Única",
            sku: sku(p.handle, v.size, v.color),
            weight: v.weight,
            options: (options.length
              ? { ...(v.size && { Talle: v.size }), ...(v.color && { Color: v.color }) }
              : { Variante: "Única" }) as Record<string, string>,
            prices: [{ amount: v.price, currency_code: "ars" }],
          })),
        }
      }),
    },
  })

  const variants = await all(
    container,
    "variant",
    ["id", "sku", "inventory_items.inventory_item_id"],
    { product_id: created.map((p) => p.id) }
  )
  const stock = new Map(products.flatMap((p) => p.variants.map((v) => [sku(p.handle, v.size, v.color), v.stock])))
  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: variants.map((v) => ({
        location_id: location.id,
        inventory_item_id: v.inventory_items[0].inventory_item_id,
        stocked_quantity: stock.get(v.sku) ?? 0,
      })),
    },
  })

  // Cada color muestra sus fotos.
  for (const product of products) {
    const saved = created.find((p) => p.handle === product.handle)!
    for (const variant of product.variants) {
      const urls = (product.photos[variant.color] ?? []).map(urlOf)
      const id = variants.find((v) => v.sku === sku(product.handle, variant.size, variant.color))?.id
      if (!variant.color || !urls.length || !id) continue
      await batchVariantImagesWorkflow(container).run({
        input: { variant_id: id, add: saved.images.filter((i) => urls.includes(i.url)).map((i) => i.id) },
      })
      await updateProductVariantsWorkflow(container).run({
        input: { selector: { id }, update: { thumbnail: urls[0] } },
      })
    }
  }

  await container
    .resolve(Modules.SEARCH)
    .reindex()
    .catch((error: Error) =>
      container.resolve(ContainerRegistrationKeys.LOGGER).warn(`No se pudo actualizar el buscador: ${error.message}`)
    )
  return created.length
}
