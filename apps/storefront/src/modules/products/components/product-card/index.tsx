import { getPercentageDiff } from "@lib/util/get-percentage-diff"
import { convertToLocale } from "@lib/util/money"
import { hasFreeShipping, installmentsText, Perks } from "@lib/util/perks"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "@modules/products/components/thumbnail"

type ProductCardProps = {
  handle: string
  title: string
  brand?: string | null
  thumbnail?: string | null
  images?: { url?: string }[] | null
  price: number | null
  original: number | null
  currency: string
  perks: Perks
  badge?: string
}

// La única card de producto de la tienda. Cada línea reserva su alto aunque esté
// vacía, para que todas las cards midan lo mismo.
const ProductCard = ({
  handle,
  title,
  brand,
  thumbnail,
  images,
  price,
  original,
  currency,
  perks,
  badge,
}: ProductCardProps) => {
  const format = (amount: number) => convertToLocale({ amount, currency_code: currency })
  const onSale = price !== null && original !== null && original > price

  return (
    <LocalizedClientLink
      href={`/products/${handle}`}
      className="flex h-full flex-col overflow-hidden rounded-base border border-ui-border-base bg-card"
      data-testid="product-wrapper"
    >
      <div className="relative border-b border-ui-border-base">
        <Thumbnail
          thumbnail={thumbnail}
          images={images}
          alt={title}
          size="square"
          className="w-full !rounded-none !shadow-none"
        />
        <span className="absolute bottom-2 left-2 flex gap-1">
          {badge && (
            <span className="rounded-soft bg-[#16181d] px-2 txt-compact-small-plus uppercase text-[#ffffff]">
              {badge}
            </span>
          )}
          {onSale && (
            <span className="rounded-soft bg-[#2968c8] px-2 txt-compact-small-plus uppercase text-[#ffffff]">
              Oferta
            </span>
          )}
        </span>
      </div>
      <div className="flex flex-col p-3">
        <span className="line-clamp-2 h-10 txt-medium text-ui-fg-base" data-testid="product-title">
          {title}
        </span>
        <span className="h-5 truncate txt-small-plus uppercase text-ui-fg-base">{brand}</span>
        <s className="mt-1 h-5 txt-small text-ui-fg-muted" data-testid="original-price">
          {onSale && format(original)}
        </s>
        {/* En tarjetas angostas el descuento baja de renglón: el alto queda reservado. */}
        <span className="flex h-[52px] flex-wrap content-start items-center gap-x-2 large:h-7 large:flex-nowrap">
          <span className="text-[22px] leading-7 text-ui-fg-base" data-testid="price">
            {price !== null && format(price)}
          </span>
          {onSale && (
            <span className="shrink-0 rounded-soft bg-[#0a6b39] px-1 txt-compact-small-plus text-[#ffffff]">
              {getPercentageDiff(original, price)}% OFF
            </span>
          )}
        </span>
        <span className="line-clamp-2 h-10 txt-small text-ui-fg-subtle">
          {price !== null && installmentsText(price, currency, perks)}
        </span>
        <span className="h-5">
          {price !== null && hasFreeShipping(price, perks) && (
            <span className="rounded-soft bg-[#0a6b39]/10 px-1.5 txt-compact-small-plus text-[#0a6b39] dark:text-[#63d29a]">
              Envío gratis
            </span>
          )}
        </span>
      </div>
    </LocalizedClientLink>
  )
}

export default ProductCard
