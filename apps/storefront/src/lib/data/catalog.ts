import { HttpTypes } from "@medusajs/types"
import { CatalogItem, slugify } from "@lib/util/catalog-filters"
import { getProductPrice } from "@lib/util/get-product-price"
import { listCategories } from "./categories"
import { listProducts } from "./products"

/** Todos los productos de una página, para filtrarlos y contar las opciones. */
export async function listCatalog(regionId: string, query: HttpTypes.StoreProductListParams = {}) {
  const products: HttpTypes.StoreProduct[] = []
  // shortcut: hasta 1000 productos filtrados en la tienda; con más, filtrar en el buscador del backend.
  for (let page = 1; page <= 10; page++) {
    const { response, nextPage } = await listProducts({
      pageParam: page,
      regionId,
      queryParams: { order: "-created_at", ...query, limit: 100 },
    })
    products.push(...response.products)
    if (!nextPage) break
  }
  return products
}

export async function toCatalogItems(products: HttpTypes.StoreProduct[]) {
  const categories = await listCategories({ fields: "id,name,handle,parent_category_id", limit: 200 })
  const byId = new Map(categories.map((c) => [c.id, c]))
  const withParents = (id: string): { slug: string; label: string }[] => {
    const c = byId.get(id)
    if (!c) return []
    const own = { slug: c.handle, label: c.name }
    return c.parent_category_id ? [own, ...withParents(c.parent_category_id)] : [own]
  }

  return products.map((product): CatalogItem & { product: HttpTypes.StoreProduct } => {
    const price = getProductPrice({ product }).cheapestPrice
    const titles = new Map(product.options?.map((o) => [o.id, o.title]))
    return {
      product,
      id: product.id,
      brand: product.collection?.title,
      categories: (product.categories ?? []).flatMap((c) => withParents(c.id)),
      price: price?.calculated_price_number ?? null,
      original: price?.original_price_number ?? null,
      createdAt: String(product.created_at ?? ""),
      variants: (product.variants ?? []).map((v) =>
        Object.fromEntries(
          (v.options ?? []).flatMap((o) => {
            const title = o.option?.title ?? titles.get(o.option_id ?? "")
            return title && o.value && slugify(o.value) ? [[title, o.value]] : []
          })
        )
      ),
    }
  })
}
