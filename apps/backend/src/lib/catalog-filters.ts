// Copia de storefront/src/lib/util/catalog-filters.ts (las dos apps no comparten paquete); un test compara que coincidan.

export type CatalogItem = {
  id: string
  brand?: string | null
  // Incluye las categorías de arriba: un buzo de una subcategoría también es un buzo.
  categories: { slug: string; label: string }[]
  price: number | null
  original: number | null
  createdAt: string
  // Opciones de cada variante, por ejemplo { Color: "Negro", Talle: "M" }.
  variants: Record<string, string>[]
}

export type FilterGroup = { key: string; label: string; options: { slug: string; label: string }[] }

export type Filters = {
  selected: Record<string, string[]>
  min?: number
  max?: number
  offers: boolean
  freeShipping: boolean
  sort: string
  page: number
}

export const SORTS = [
  { value: "", label: "Recomendados" },
  { value: "menor-precio", label: "Menor precio" },
  { value: "mayor-precio", label: "Mayor precio" },
  { value: "nuevos", label: "Más nuevos" },
]

export const slugify = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

const SIZE_ORDER = ["xxs", "xs", "s", "m", "l", "xl", "xxl", "xxxl", "unico"]

const bySize = (a: { slug: string }, b: { slug: string }) => {
  const [i, j] = [SIZE_ORDER.indexOf(a.slug), SIZE_ORDER.indexOf(b.slug)]
  if (i >= 0 && j >= 0) return i - j
  return a.slug.localeCompare(b.slug, "es", { numeric: true })
}

/** Los filtros posibles según los productos que hay en la página. */
export function buildGroups(items: CatalogItem[]): FilterGroup[] {
  const groups = new Map<string, { label: string; options: Map<string, string> }>()
  const add = (key: string, label: string, slug: string, text: string) => {
    if (!groups.has(key)) groups.set(key, { label, options: new Map() })
    groups.get(key)!.options.set(slug, text)
  }

  for (const item of items) {
    item.categories.forEach((c) => add("categoria", "Categoría", c.slug, c.label))
    for (const variant of item.variants) {
      for (const [title, value] of Object.entries(variant)) add(slugify(title), title, slugify(value), value)
    }
    if (item.brand) add("marca", "Marca", slugify(item.brand), item.brand)
  }

  const order = (key: string) => (key === "categoria" ? 0 : key === "color" ? 1 : key === "talle" ? 1.5 : key === "marca" ? 3 : 2)

  return [...groups.entries()]
    .map(([key, { label, options }]) => ({
      key,
      label,
      options: [...options].map(([slug, text]) => ({ slug, label: text })).sort(bySize),
    }))
    .sort((a, b) => order(a.key) - order(b.key) || a.label.localeCompare(b.label, "es"))
}

type Params = Record<string, string | string[] | undefined>

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? ""

/** Lee la dirección. Lo que no sea un filtro conocido (por ejemplo utm_source) se ignora. */
export function parseFilters(params: Params, groups: FilterGroup[]): Filters {
  const selected: Filters["selected"] = {}

  for (const { key, options } of groups) {
    const values = first(params[key]).split(",").filter((v) => options.some((o) => o.slug === v))
    if (values.length) selected[key] = [...new Set(values)]
  }

  const amount = (name: string) => {
    const n = Number(first(params[name]))
    return first(params[name]) !== "" && Number.isFinite(n) && n >= 0 ? n : undefined
  }
  const sort = first(params.orden)

  return {
    selected,
    min: amount("desde"),
    max: amount("hasta"),
    offers: first(params.oferta) === "1",
    freeShipping: first(params.envio) === "gratis",
    sort: SORTS.some((s) => s.value === sort) ? sort : "",
    page: Math.max(1, Math.floor(amount("pagina") ?? 1)),
  }
}

/** La parte de la dirección después del "?". Las comas quedan sin codificar para que se lea. */
export function toQuery(filters: Filters, extra: Record<string, string> = {}): string {
  const pairs: [string, string][] = [
    ...Object.entries(extra),
    ...Object.entries(filters.selected).map(([k, v]): [string, string] => [k, v.join(",")]),
  ]
  if (filters.min !== undefined) pairs.push(["desde", String(filters.min)])
  if (filters.max !== undefined) pairs.push(["hasta", String(filters.max)])
  if (filters.offers) pairs.push(["oferta", "1"])
  if (filters.freeShipping) pairs.push(["envio", "gratis"])
  if (filters.sort) pairs.push(["orden", filters.sort])
  if (filters.page > 1) pairs.push(["pagina", String(filters.page)])

  return pairs
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/%2C/g, ",")}`)
    .join("&")
}

/** Marca o desmarca un valor. Cambiar un filtro vuelve a la primera página. */
export function toggle(filters: Filters, key: string, slug: string): Filters {
  const current = filters.selected[key] ?? []
  const values = current.includes(slug) ? current.filter((v) => v !== slug) : [...current, slug]
  const selected = { ...filters.selected, [key]: values }
  if (!values.length) delete selected[key]
  return { ...filters, selected, page: 1 }
}

const isOffer = (item: CatalogItem) => item.price !== null && item.original !== null && item.original > item.price

/** Dentro de un filtro alcanza con un valor; entre filtros, todos. Color y talle, en la misma variante. */
export function matches(item: CatalogItem, filters: Filters, freeShippingFrom = 0): boolean {
  const { categoria, marca, ...options } = filters.selected

  if (categoria && !item.categories.some((c) => categoria.includes(c.slug))) return false
  if (marca && !marca.includes(slugify(item.brand ?? ""))) return false
  if (filters.min !== undefined && (item.price === null || item.price < filters.min)) return false
  if (filters.max !== undefined && (item.price === null || item.price > filters.max)) return false
  if (filters.offers && !isOffer(item)) return false
  if (filters.freeShipping && !(freeShippingFrom > 0 && (item.price ?? 0) >= freeShippingFrom)) return false

  const wanted = Object.entries(options)
  return (
    !wanted.length ||
    item.variants.some((variant) => {
      const values = Object.fromEntries(Object.entries(variant).map(([t, v]) => [slugify(t), slugify(v)]))
      return wanted.every(([key, slugs]) => slugs.includes(values[key]))
    })
  )
}

export function sortItems<T extends CatalogItem>(items: T[], sort: string): T[] {
  const price = (i: CatalogItem, missing: number) => i.price ?? missing
  if (sort === "menor-precio") return [...items].sort((a, b) => price(a, Infinity) - price(b, Infinity))
  if (sort === "mayor-precio") return [...items].sort((a, b) => price(b, -Infinity) - price(a, -Infinity))
  if (sort === "nuevos") return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return items
}
