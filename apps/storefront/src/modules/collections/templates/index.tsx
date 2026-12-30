import { notFound } from "next/navigation"

import { HttpTypes } from "@medusajs/types"
import { listCatalog } from "@lib/data/catalog"
import { getRegion } from "@lib/data/regions"
import Catalog from "@modules/store/components/catalog"

export default async function CollectionTemplate({
  collection,
  countryCode,
  searchParams,
}: {
  collection: HttpTypes.StoreCollection
  countryCode: string
  searchParams: Record<string, string | string[] | undefined>
}) {
  const region = await getRegion(countryCode)
  if (!region) notFound()

  return (
    <div className="content-container py-6">
      <h1 className="mb-4 text-2xl">{collection.title}</h1>
      <Catalog
        products={await listCatalog(region.id, { collection_id: [collection.id] })}
        region={region}
        path={`/collections/${collection.handle}`}
        searchParams={searchParams}
        hide={["marca"]}
      />
    </div>
  )
}
