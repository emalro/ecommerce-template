import { CatalogItem } from "./catalog-filters"

export type Category = { id: string; name: string; handle: string; parent_category_id?: string | null }

/** Los productos como los filtra la tienda, para contar cuántos muestra un enlace. */
export function linkCatalog(products: any[], categories: Category[]): CatalogItem[] {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const withParents = (id: string): CatalogItem["categories"] => {
    const c = byId.get(id)
    if (!c) return []
    const own = { slug: c.handle, label: c.name }
    return c.parent_category_id ? [own, ...withParents(c.parent_category_id)] : [own]
  }

  return products.map((product) => {
    const variants: any[] = product.variants ?? []
    const cheapest = variants
      .map((v) => v.calculated_price)
      .filter((p) => typeof p?.calculated_amount === "number")
      .sort((a, b) => a.calculated_amount - b.calculated_amount)[0]

    return {
      id: product.id,
      brand: product.collection?.title,
      categories: (product.categories ?? []).flatMap((c: { id: string }) => withParents(c.id)),
      price: cheapest ? Number(cheapest.calculated_amount) : null,
      original: cheapest ? Number(cheapest.original_amount ?? cheapest.calculated_amount) : null,
      createdAt: new Date(product.created_at).toISOString(),
      variants: variants.map((v) =>
        Object.fromEntries(
          (v.options ?? []).flatMap((o: any) => (o.option?.title && o.value ? [[o.option.title, o.value]] : []))
        )
      ),
    }
  })
}
