"use client"

import type { Hit } from "instantsearch.js"
import { useEffect, useRef, useState } from "react"
import { useHits, useInstantSearch } from "react-instantsearch"

import useSearchSettled from "@lib/hooks/use-search-settled"
import { Text } from "@modules/common/components/ui"
import { indexedCurrency, priceAttribute, PriceField } from "@lib/search-client"
import { mixPromos } from "@lib/util/mix-promos"
import { Perks } from "@lib/util/perks"
import ProductCard from "@modules/products/components/product-card"
import type { PromoCard } from "@modules/products/components/promo-cards"
import SkeletonProductGrid from "@modules/skeletons/templates/skeleton-product-grid"
import SearchPagination from "./pagination"

type ProductHit = Hit<
  {
    title: string | null
    handle: string | null
    thumbnail: string | null
    brand?: string | null
  } & HitPricing
>

/** The per-currency price fields a hit may carry, e.g. `min_price_eur`. */
type HitPricing = Record<string, unknown>

type StoreHitsProps = {
  hitsPerPage: number
  currencyCode: string
  perks: Perks
  promos: PromoCard[]
}

const StoreHits = ({ hitsPerPage, currencyCode, perks, promos }: StoreHitsProps) => {
  const { items } = useHits<ProductHit>()
  const { status, error, indexUiState } = useInstantSearch()
  const { isSearching, hasNoResultsYet } = useSearchSettled()

  const { page, ...refinements } = indexUiState
  const currentPage = page ?? 1
  const [seed] = useState(Math.random)
  const refinementKey = JSON.stringify(refinements)

  const settled = useRef({ page: currentPage, refinementKey })

  useEffect(() => {
    if (!isSearching) {
      settled.current = { page: currentPage, refinementKey }
    }
  }, [isSearching, currentPage, refinementKey])

  const isPagingOnly =
    refinementKey === settled.current.refinementKey &&
    currentPage !== settled.current.page

  const showSkeleton = hasNoResultsYet || (isSearching && isPagingOnly)

  const cards: PromoCard[] = items.flatMap((hit) => {
    if (!hit.handle) return []
    const amount = (attribute: PriceField) => {
      const value = (hit as HitPricing)[priceAttribute(attribute, currencyCode)]
      return typeof value === "number" ? value : null
    }
    return [{
      key: hit.objectID,
      node: (
        <ProductCard
          handle={hit.handle}
          title={hit.title ?? ""}
          brand={hit.brand}
          thumbnail={hit.thumbnail}
          price={amount("min_price")}
          original={amount("original_price")}
          currency={indexedCurrency(currencyCode)}
          perks={perks}
        />
      ),
    }]
  })
  // Quien busca algo puntual no ve publicidad.
  const visiblePromos = indexUiState.query
    ? []
    : promos.filter((promo) => !items.some((hit) => hit.handle === promo.handle))

  if (status === "error") {
    return (
      <Text
        className="py-16 text-center text-ui-fg-error"
        data-testid="products-error"
      >
        No se pudieron cargar los productos
        {error?.message ? `: ${error.message}` : "."}
      </Text>
    )
  }

  return (
    <>
      {showSkeleton ? (
        <SkeletonProductGrid numberOfProducts={hitsPerPage} />
      ) : !items.length ? (
        <Text
          className="py-16 text-center text-ui-fg-subtle"
          data-testid="no-products"
        >
          No hay productos con esos filtros.
        </Text>
      ) : (
        <ul
          className="grid grid-cols-2 w-full small:grid-cols-3 medium:grid-cols-4 gap-3"
          data-testid="products-list"
        >
          {mixPromos(cards, visiblePromos, seed).map(({ key, node }) => (
            <li key={key}>{node}</li>
          ))}
        </ul>
      )}
      <SearchPagination />
    </>
  )
}

export default StoreHits
