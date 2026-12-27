import { getPercentageDiff } from "@lib/util/get-percentage-diff"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"

type LineItemPriceProps = {
  item: HttpTypes.StoreCartLineItem | HttpTypes.StoreOrderLineItem
  currencyCode: string
}

const LineItemPrice = ({
  item,
  currencyCode,
}: LineItemPriceProps) => {
  const { total, original_total } = item
  // Precio de lista: el anterior a la oferta, o el anterior al cupón.
  const originalPrice = Math.max(
    original_total ?? 0,
    (item.compare_at_unit_price ?? 0) * item.quantity
  )
  const currentPrice = total ?? 0
  const hasReducedPrice = currentPrice < originalPrice

  return (
    <div className="flex flex-col gap-x-2 text-ui-fg-subtle items-end">
      <div className="text-left">
        {hasReducedPrice && (
          <p className="flex items-center justify-end gap-2 txt-small">
            <span
              className="line-through text-ui-fg-muted"
              data-testid="product-original-price"
            >
              {convertToLocale({
                amount: originalPrice,
                currency_code: currencyCode,
              })}
            </span>
            <span className="whitespace-nowrap rounded-soft bg-[#0a6b39] px-1 font-bold text-[#ffffff]">
              {getPercentageDiff(originalPrice, currentPrice)}% OFF
            </span>
          </p>
        )}
        <span
          className="block text-right text-base-regular text-ui-fg-base"
          data-testid="product-price"
        >
          {convertToLocale({
            amount: currentPrice,
            currency_code: currencyCode,
          })}
        </span>
      </div>
    </div>
  )
}

export default LineItemPrice
