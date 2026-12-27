import { Perks } from "@lib/util/perks"
import PricePerks from "../price-perks"
import { getProductPrice } from "@lib/util/get-product-price"
import { convertToLocale } from "@lib/util/money"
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

  const withoutTax = (
    variant?.calculated_price as { calculated_amount_without_tax?: number } | undefined
  )?.calculated_amount_without_tax

  return (
    <div className="flex flex-col gap-1 text-ui-fg-base">
      {selectedPrice.price_type === "sale" && (
        <s
          className="txt-medium text-ui-fg-muted"
          data-testid="original-product-price"
          data-value={selectedPrice.original_price_number}
        >
          {selectedPrice.original_price}
        </s>
      )}
      <span className="flex flex-wrap items-center gap-x-3 text-[36px] leading-10">
        <span>
          {!variant && "Desde "}
          <span
            data-testid="product-price"
            data-value={selectedPrice.calculated_price_number}
          >
            {selectedPrice.calculated_price}
          </span>
        </span>
        {selectedPrice.price_type === "sale" && (
          <span className="rounded-soft bg-[#0a6b39] px-1.5 txt-medium font-bold text-[#ffffff]">
            {selectedPrice.percentage_diff}% OFF
          </span>
        )}
      </span>
      {typeof withoutTax === "number" && (
        <span className="txt-small text-ui-fg-muted">
          Precio sin impuestos nacionales:{" "}
          {convertToLocale({ amount: withoutTax, currency_code: selectedPrice.currency_code })}
        </span>
      )}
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
