import { HttpTypes } from "@medusajs/types"
import { XMarkMini } from "@medusajs/icons"

import { toCatalogItems } from "@lib/data/catalog"
import { listCategories } from "@lib/data/categories"
import { getStoreConfig } from "@lib/data/store"
import {
  buildGroups,
  FilterGroup,
  Filters,
  matches,
  parseFilters,
  SORTS,
  sortItems,
  toggle,
  toQuery,
} from "@lib/util/catalog-filters"
import { swatch } from "@lib/util/color-swatch"
import { mixPromos } from "@lib/util/mix-promos"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductPreview from "@modules/products/components/product-preview"
import { getPromoCards, PromoCard } from "@modules/products/components/promo-cards"
import FilterPanel, { PriceForm } from "./panel"

const PAGE_SIZE = 12

type Props = {
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
  path: string
  searchParams: Record<string, string | string[] | undefined>
  // Lo que la página ya fija (por ejemplo la búsqueda) y los filtros que ahí no tienen sentido.
  extra?: Record<string, string>
  hide?: string[]
  // En una categoría: ella y las de arriba no se ofrecen como filtro.
  within?: string[]
  empty?: string
}

export default async function Catalog({
  products,
  region,
  path,
  searchParams,
  extra = {},
  hide = [],
  within,
  empty = "Todavía no hay productos acá.",
}: Props) {
  const [items, { freeShippingFrom }] = await Promise.all([toCatalogItems(products), getStoreConfig()])

  if (!items.length) {
    return <p className="text-ui-fg-subtle">{empty}</p>
  }

  // En el listado general se ven las categorías principales; las subcategorías quedan plegadas.
  const subcategories = new Set(
    within
      ? []
      : (await listCategories({ fields: "handle,parent_category_id", limit: 200 }))
          .filter((c) => c.parent_category_id)
          .map((c) => c.handle)
  )

  const all = buildGroups(items)
    .filter((g) => !hide.includes(g.key))
    .map((g) => (g.key === "categoria" ? { ...g, options: g.options.filter((o) => !within?.includes(o.slug)) } : g))
    .filter((g) => g.options.length)
  const filters = parseFilters(searchParams, all)
  // Un filtro con una sola opción no filtra nada.
  const groups = all.filter((g) => g.options.length > 1 || (within && g.key === "categoria") || filters.selected[g.key])
  const free = Number(freeShippingFrom) || 0
  const count = (f: Filters) => items.filter((i) => matches(i, f, free)).length

  const found = sortItems(items.filter((i) => matches(i, filters, free)), filters.sort)
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE))
  const page = Math.min(filters.page, pages)
  const visible = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const href = (f: Filters) => {
    const query = toQuery(f, extra)
    return query ? `${path}?${query}` : path
  }
  const link = (f: Filters) => ({ href: href(f), scroll: false as const })
  const clean: Filters = { selected: {}, offers: false, freeShipping: false, sort: filters.sort, page: 1 }

  const chips = [
    ...groups.flatMap((g) =>
      (filters.selected[g.key] ?? []).map((slug) => ({
        label: `${g.key === "color" || g.key === "categoria" || g.key === "marca" ? "" : `${g.label} `}${g.options.find((o) => o.slug === slug)?.label}`,
        to: toggle(filters, g.key, slug),
      }))
    ),
    ...(filters.min !== undefined ? [{ label: `Desde $ ${filters.min}`, to: { ...filters, min: undefined, page: 1 } }] : []),
    ...(filters.max !== undefined ? [{ label: `Hasta $ ${filters.max}`, to: { ...filters, max: undefined, page: 1 } }] : []),
    ...(filters.offers ? [{ label: "En oferta", to: { ...filters, offers: false, page: 1 } }] : []),
    ...(filters.freeShipping ? [{ label: "Envío gratis", to: { ...filters, freeShipping: false, page: 1 } }] : []),
  ]

  const option = (g: FilterGroup, o: FilterGroup["options"][number]) => {
    const on = !!filters.selected[g.key]?.includes(o.slug)
    // Cuántos quedan si se elige, con los demás filtros puestos.
    const n = count({ ...filters, selected: { ...filters.selected, [g.key]: [o.slug] } })
    const color = g.key === "color" ? swatch(o.label) : undefined
    const list = g.key === "categoria" || g.key === "marca"

    const body = color ? (
      <>
        <span
          className={`h-7 w-7 rounded-full ${on ? "ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-ui-bg-base" : "border border-black/20 dark:border-white/40"}`}
          style={{ background: color }}
        />
        <span className="text-ui-fg-base">{o.label}</span>
        <span className="-mt-1.5 text-ui-fg-muted">{n}</span>
      </>
    ) : list ? (
      <>
        <span
          aria-hidden="true"
          className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded border text-xs ${on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]" : "border-ui-border-strong"}`}
        >
          {on ? "✓" : ""}
        </span>
        <span>{o.label}</span>
        <span className="ml-auto text-ui-fg-muted">{n}</span>
      </>
    ) : (
      o.label
    )

    const style = color
      ? "flex w-14 flex-col items-center gap-1.5 py-1 text-xs"
      : list
        ? "flex min-h-8 items-center gap-2.5 text-small-regular"
        : `flex h-10 min-w-12 items-center justify-center rounded-lg border px-2.5 text-small-regular ${on ? "border-2 border-[var(--accent)] font-semibold" : "border-ui-border-base"}`

    // Sin resultados no se puede elegir, pero sí quitar. En las listas largas directamente se ocultan.
    if (!n && !on && list) return null
    if (!n && !on) {
      return (
        <span key={o.slug} className={`${style} opacity-40`} aria-disabled="true">
          {body}
        </span>
      )
    }

    return (
      <LocalizedClientLink
        key={o.slug}
        {...link(toggle(filters, g.key, o.slug))}
        className={style}
        aria-current={on ? "true" : undefined}
        aria-label={`${on ? "Quitar" : "Filtrar por"} ${g.label} ${o.label}`}
      >
        {body}
      </LocalizedClientLink>
    )
  }

  const section = (title: string, children: React.ReactNode) => (
    <div key={title} className="border-t border-ui-border-base py-4">
      <h2 className="mb-2.5 txt-compact-small-plus">{title}</h2>
      {children}
    </div>
  )

  const toggles = [
    { label: "Solo ofertas", on: filters.offers, to: { ...filters, offers: !filters.offers, page: 1 }, n: count({ ...filters, offers: true }) },
    ...(free > 0
      ? [{ label: "Envío gratis", on: filters.freeShipping, to: { ...filters, freeShipping: !filters.freeShipping, page: 1 }, n: count({ ...filters, freeShipping: true }) }]
      : []),
  ].filter((t) => t.n > 0 || t.on)

  const input = "h-10 w-full min-w-0 rounded-lg border border-ui-border-base bg-ui-bg-base px-3 text-small-regular"

  const promos = extra.q ? [] : (await getPromoCards(region)).filter((p) => !found.some((i) => i.product.handle === p.handle))
  const cards: PromoCard[] = visible.map(({ product }) => ({
    key: product.id,
    node: <ProductPreview product={product} region={region} />,
  }))

  return (
    <div className="flex flex-col gap-4 small:flex-row small:items-start small:gap-6">
      <FilterPanel results={found.length}>
        <p className="py-3 text-small-regular text-ui-fg-subtle" data-testid="result-count">
          {found.length} {found.length === 1 ? "producto" : "productos"}
        </p>
        {section(
          "Ordenar por",
          <div className="flex flex-wrap gap-2">
            {SORTS.map((s) => (
              <LocalizedClientLink
                key={s.value}
                {...link({ ...filters, sort: s.value, page: 1 })}
                aria-current={filters.sort === s.value ? "true" : undefined}
                className={`rounded-full border px-3 py-1.5 text-small-regular ${filters.sort === s.value ? "border-[var(--accent)] font-semibold" : "border-ui-border-base"}`}
              >
                {s.label}
              </LocalizedClientLink>
            ))}
          </div>
        )}
        {groups.map((g) => {
          const list = g.key === "categoria" || g.key === "marca"
          const box = list ? "flex flex-col" : "flex flex-wrap gap-2"
          const picked = filters.selected[g.key] ?? []
          // Con un talle en letras a la vista, las otras medidas (número, largo) arrancan cerradas.
          const extraSize = !list && !["color", "talle"].includes(g.key) && groups.some((o) => o.key === "talle")

          if (extraSize) {
            return (
              <details key={g.key} open={!!picked.length} className="border-t border-ui-border-base py-2">
                <summary className="cursor-pointer py-2 txt-compact-small-plus">{g.label}</summary>
                <div className={`${box} pt-1`}>{g.options.map((o) => option(g, o))}</div>
              </details>
            )
          }

          const folded = g.key === "categoria" ? g.options.filter((o) => subcategories.has(o.slug)) : []
          return section(
            g.label,
            <>
              <div className={box}>{g.options.filter((o) => !folded.includes(o)).map((o) => option(g, o))}</div>
              {folded.length > 0 && (
                <details open={folded.some((o) => picked.includes(o.slug))}>
                  <summary className="cursor-pointer py-2 text-small-regular underline">Ver subcategorías</summary>
                  <div className={box}>{folded.map((o) => option(g, o))}</div>
                </details>
              )}
            </>
          )
        })}
        {section(
          "Precio",
          // Formulario común: funciona sin JavaScript y conserva los demás filtros.
          <PriceForm className="flex items-center gap-2" key={`${filters.min}-${filters.max}`}>
            {[...new URLSearchParams(toQuery({ ...filters, min: undefined, max: undefined, page: 1 }, extra))].map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <input type="number" min={0} name="desde" defaultValue={filters.min} aria-label="Precio mínimo" placeholder="Mínimo" className={input} />
            <input type="number" min={0} name="hasta" defaultValue={filters.max} aria-label="Precio máximo" placeholder="Máximo" className={input} />
            <button type="submit" className="h-10 shrink-0 rounded-lg border border-ui-border-base px-3 text-small-regular">
              Ir
            </button>
          </PriceForm>
        )}
        {toggles.length > 0 &&
          section(
            "Más",
            <div className="flex flex-col">
              {toggles.map((t) => (
                <LocalizedClientLink key={t.label} {...link(t.to)} aria-current={t.on ? "true" : undefined} className="flex min-h-8 items-center gap-2.5 text-small-regular">
                  <span
                    aria-hidden="true"
                    className={`flex h-[18px] w-[18px] items-center justify-center rounded border text-xs ${t.on ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-text)]" : "border-ui-border-strong"}`}
                  >
                    {t.on ? "✓" : ""}
                  </span>
                  {t.label}
                  <span className="ml-auto text-ui-fg-muted">{t.n}</span>
                </LocalizedClientLink>
              ))}
            </div>
          )}
      </FilterPanel>

      <div className="w-full min-w-0">
        {chips.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {chips.map((c) => (
              <LocalizedClientLink
                key={c.label}
                {...link(c.to)}
                aria-label={`Quitar filtro ${c.label}`}
                className="flex h-8 items-center gap-1 rounded-full border border-ui-border-base bg-ui-bg-base px-3 text-small-regular"
              >
                {c.label}
                <XMarkMini />
              </LocalizedClientLink>
            ))}
            <LocalizedClientLink {...link(clean)} className="px-2 text-small-regular underline">
              Borrar todo
            </LocalizedClientLink>
          </div>
        )}
        {!found.length ? (
          <p className="py-16 text-center text-ui-fg-subtle" data-testid="no-products">
            No hay productos con esos filtros.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 small:grid-cols-3 medium:grid-cols-4" data-testid="products-list">
            {mixPromos(cards, promos, Math.random()).map(({ key, node }) => (
              <li key={key}>{node}</li>
            ))}
          </ul>
        )}
        {pages > 1 && (
          <nav aria-label="Páginas" className="mt-10 flex justify-center gap-2" data-testid="product-pagination">
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <LocalizedClientLink
                key={n}
                href={href({ ...filters, page: n })}
                aria-current={n === page ? "page" : undefined}
                className={`flex h-10 min-w-10 items-center justify-center rounded-lg border ${n === page ? "border-[var(--accent)] font-semibold" : "border-ui-border-base"}`}
              >
                {n}
              </LocalizedClientLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  )
}
