import { listOffers } from "@lib/data/offers"
import { getRegion } from "@lib/data/regions"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import ProductPreview from "@modules/products/components/product-preview"

export const metadata: Metadata = {
  title: "Ofertas",
  description: "Productos con descuento.",
}

export default async function OffersPage(props: {
  params: Promise<{ countryCode: string }>
}) {
  const { countryCode } = await props.params
  const region = await getRegion(countryCode)

  if (!region) {
    notFound()
  }

  const offers = await listOffers(region.id)

  return (
    <div className="content-container py-6">
      <h1 className="mb-5 text-2xl">Ofertas</h1>
      {offers.length === 0 && (
        <p className="text-ui-fg-subtle">Por ahora no hay productos en oferta.</p>
      )}
      <div className="grid grid-cols-2 small:grid-cols-5 gap-3">
        {offers.map((product) => (
          <ProductPreview key={product.id} product={product} region={region} />
        ))}
      </div>
    </div>
  )
}
