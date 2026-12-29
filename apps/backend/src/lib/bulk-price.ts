export type PriceItem = {
  product_id: string
  product: string
  brand: string
  categories: string[]
  variant_id: string
  variant: string
  price_set_id: string
  price_id: string
  before: number
  after: number
}

export type CatalogProduct = {
  id: string
  title: string
  collection?: { id: string; title: string } | null
  categories?: ({ id: string; name: string } | null)[] | null
  variants?: {
    id: string
    title?: string | null
    price_set?: {
      id: string
      prices?: ({
        id: string
        amount: unknown
        currency_code?: string | null
        price_list_id?: string | null
      } | null)[] | null
    } | null
  }[] | null
}

/** Nunca devuelve cero: si el redondeo se come el precio, queda sin redondear. */
export function newPrice(amount: number, percent: number, round: boolean) {
  const exact = Math.round(amount * (100 + percent)) / 100
  return (round && Math.round(exact / 100) * 100) || exact
}

/** Precios normales en pesos que cambiarían. Las listas de precios (ofertas) no se tocan. */
export function planChange(
  products: CatalogProduct[],
  filter: { categoryIds?: string[]; collectionId?: string | null; percent: number; round: boolean }
): PriceItem[] {
  return products
    .filter(
      (p) =>
        (!filter.categoryIds || p.categories?.some((c) => c && filter.categoryIds!.includes(c.id))) &&
        (!filter.collectionId || p.collection?.id === filter.collectionId)
    )
    .flatMap((p) =>
      (p.variants ?? []).flatMap((v) =>
        (v.price_set?.prices ?? []).flatMap((price) => {
          if (!price || price.price_list_id || price.currency_code !== "ars") return []
          const before = Number(price.amount)
          const after = newPrice(before, filter.percent, filter.round)
          if (after === before) return []
          return [{
            product_id: p.id,
            product: p.title,
            brand: p.collection?.title ?? "",
            categories: (p.categories ?? []).flatMap((c) => (c ? [c.name] : [])),
            variant_id: v.id,
            variant: v.title ?? "",
            price_set_id: v.price_set!.id,
            price_id: price.id,
            before,
            after,
          }]
        })
      )
    )
}

/** Cambia si cambió cualquier precio de la vista previa: evita aplicar dos veces o sobre datos viejos. */
export const planToken = (items: PriceItem[]) =>
  items.map((i) => `${i.price_id}:${i.before}:${i.after}`).sort().join("|")

/** Cuánto varió en promedio cada categoría, componiendo los cambios de cada precio. */
export function variationByCategory(changes: { items: PriceItem[] }[]) {
  const prices = new Map<string, { factor: number; categories: string[] }>()
  for (const item of changes.flatMap((c) => c.items)) {
    const price = prices.get(item.price_id) ?? { factor: 1, categories: item.categories }
    price.factor *= item.after / item.before
    prices.set(item.price_id, price)
  }
  const totals = new Map<string, number[]>()
  for (const { factor, categories } of prices.values()) {
    for (const name of categories) totals.set(name, [...(totals.get(name) ?? []), factor])
  }
  return [...totals]
    .map(([category, f]) => ({
      category,
      percent: Math.round((f.reduce((a, b) => a + b, 0) / f.length - 1) * 1000) / 10,
    }))
    .sort((a, b) => b.percent - a.percent)
}
