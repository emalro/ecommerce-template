import { Metadata } from "next"
import { notFound } from "next/navigation"

import { listCatalog } from "@lib/data/catalog"
import { getRegion } from "@lib/data/regions"
import Catalog from "@modules/store/components/catalog"

export const metadata: Metadata = {
  title: "Tienda",
  description: "Mirá todos nuestros productos.",
}

export default async function StorePage(props: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const region = await getRegion((await props.params).countryCode)

  if (!region) {
    notFound()
  }

  return (
    <div className="content-container py-6" data-testid="category-container">
      <h1 className="mb-4 text-2xl" data-testid="store-page-title">Todos los productos</h1>
      <Catalog products={await listCatalog(region.id)} region={region} path="/store" searchParams={await props.searchParams} />
    </div>
  )
}
