import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listOffers } from "@lib/data/offers"
import { getRegion } from "@lib/data/regions"
import Catalog from "@modules/store/components/catalog"

export const metadata: Metadata = {
  title: "Ofertas",
  description: "Productos con descuento.",
}

export default async function OffersPage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const region = await getRegion((await props.params).countryCode)

  if (!region) {
    notFound()
  }

  return (
    <div className="content-container py-6">
      <h1 className="mb-4 text-2xl">Ofertas</h1>
      <Catalog
        products={await listOffers(region.id)}
        region={region}
        path="/offers"
        searchParams={await props.searchParams}
        empty="Por ahora no hay productos en oferta."
      />
    </div>
  )
}
