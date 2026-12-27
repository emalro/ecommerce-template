import { VariantPrice } from "types/global"

export default async function PreviewPrice({ price }: { price: VariantPrice }) {
  if (!price) {
    return null
  }

  return (
    <>
      {price.price_type === "sale" && (
        <span className="flex flex-wrap items-center gap-2 txt-small">
          <span className="rounded-soft bg-[#0a6b39] px-1.5 font-bold text-white">
            {price.percentage_diff}% OFF
          </span>
          <s className="text-ui-fg-muted" data-testid="original-price">
            {price.original_price}
          </s>
        </span>
      )}
      <span className="text-[22px] leading-7 text-ui-fg-base" data-testid="price">
        {price.calculated_price}
      </span>
    </>
  )
}
