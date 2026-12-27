import { Perks } from "@lib/util/perks"
import PricePerks from "../price-perks"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"

export default function ProductPrice({
  product,
  variant,
  perks,
}: {
  product: HttpTypes.StoreProduct
  variant?: HttpTypes.StoreProductVariant
  perks?: Perks
}) {
  const { cheapestPrice, variantPrice } = getProductPrice({
    product,
    variantId: variant?.id,
  })

  const selectedPrice = variant ? variantPrice : cheapestPrice

  if (!selectedPrice) {
    return <div className="block w-32 h-9 bg-gray-100 animate-pulse" />
  }

  return (
    <div className="flex flex-col gap-1 text-ui-fg-base">
      {selectedPrice.price_type === "sale" && (
        <span className="flex items-center gap-2 txt-medium">
          <span className="rounded-soft bg-[#0a6b39] px-1.5 font-bold text-[#ffffff]">
            {selectedPrice.percentage_diff}% OFF
          </span>
          <s
            className="text-ui-fg-muted"
            data-testid="original-product-price"
            data-value={selectedPrice.original_price_number}
          >
            {selectedPrice.original_price}
          </s>
        </span>
      )}
      <span className="text-[32px] leading-10">
        {!variant && "Desde "}
        <span
          data-testid="product-price"
          data-value={selectedPrice.calculated_price_number}
        >
          {selectedPrice.calculated_price}
        </span>
      </span>
      {perks && (
        <PricePerks
          price={selectedPrice.calculated_price_number}
          currency={selectedPrice.currency_code}
          perks={perks}
        />
      )}
    </div>
  )
}
