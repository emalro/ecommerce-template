import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listCatalog } from "@lib/data/catalog"
import { getRegion } from "@lib/data/regions"
import Catalog from "@modules/store/components/catalog"
import SearchForm from "@modules/search/components/search-form"

type Props = {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const getQuery = (q?: string | string[]) =>
  (Array.isArray(q) ? q[0] : q)?.trim().slice(0, 200) ?? ""

export async function generateMetadata(props: Props): Promise<Metadata> {
  const query = getQuery((await props.searchParams).q)
  return {
    title: query ? `Resultados para "${query}"` : "Buscar",
    robots: { index: false, follow: true },
  }
}

export default async function SearchPage(props: Props) {
  const { countryCode } = await props.params
  const searchParams = await props.searchParams
  const query = getQuery(searchParams.q)

  const region = await getRegion(countryCode)
  if (!region) {
    notFound()
  }

  return (
    <div className="content-container py-6" data-testid="search-container">
      <h1 className="text-2xl-semi mb-6">
        {query ? `Resultados para "${query}"` : "Buscar"}
      </h1>
      <SearchForm countryCode={countryCode} defaultValue={query} className="mb-6 max-w-xl" />
      {query && (
        <Catalog
          products={await listCatalog(region.id, { q: query, order: undefined })}
          region={region}
          path="/search"
          extra={{ q: query }}
          searchParams={searchParams}
          empty="No encontramos productos para tu búsqueda. Probá con otra palabra."
        />
      )}
    </div>
  )
}
