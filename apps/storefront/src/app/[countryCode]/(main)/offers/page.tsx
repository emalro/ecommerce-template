import { listOffers } from "@lib/data/offers"
import { getRegion } from "@lib/data/regions"
import { mixPromos } from "@lib/util/mix-promos"
import { Metadata } from "next"
import { notFound } from "next/navigation"
import ProductPreview from "@modules/products/components/product-preview"
import { getPromoCards, PromoCard } from "@modules/products/components/promo-cards"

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
  const cards: PromoCard[] = offers.map((product) => ({
    key: product.id,
    node: <ProductPreview product={product} region={region} />,
  }))
  const promos = (await getPromoCards(region)).filter((promo) => !offers.some((p) => p.handle === promo.handle))

  return (
    <div className="content-container py-6">
      <h1 className="mb-5 text-2xl">Ofertas</h1>
      {offers.length === 0 && (
        <p className="text-ui-fg-subtle">Por ahora no hay productos en oferta.</p>
      )}
      <div className="grid grid-cols-2 small:grid-cols-5 gap-3">
        {mixPromos(cards, promos, Math.random()).map(({ key, node }) => (
          <div key={key}>{node}</div>
        ))}
      </div>
    </div>
  )
}
