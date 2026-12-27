import { getStoreConfig } from "@lib/data/store"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import ProductCard from "../product-card"

export default async function ProductPreview({
  product,
  region,
}: {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
}) {
  const { cheapestPrice } = getProductPrice({ product })
  const perks = await getStoreConfig()

  return (
    <ProductCard
      handle={product.handle!}
      title={product.title}
      brand={product.collection?.title}
      thumbnail={product.thumbnail}
      images={product.images}
      price={cheapestPrice?.calculated_price_number ?? null}
      original={cheapestPrice?.original_price_number ?? null}
      currency={cheapestPrice?.currency_code ?? region.currency_code}
      perks={{ installments: perks.installments, freeShippingFrom: perks.freeShippingFrom }}
    />
  )
}
