import { Campaign, listPromos } from "@lib/data/campaigns"
import { listProducts } from "@lib/data/products"
import { getStoreConfig } from "@lib/data/store"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ProductPreview from "@modules/products/components/product-preview"
import { ReactNode } from "react"

/** handle: el del producto destacado, para no repetirlo en la misma página. */
export type PromoCard = { key: string; handle?: string; node: ReactNode }

const NoticeCard = ({ promo, button }: { promo: Campaign; button: string }) => {
  const imageOnly = promo.image_only && !!promo.image
  const link = promo.link || "/store"
  const props = {
    className: `relative flex h-full min-h-[320px] flex-col justify-end overflow-hidden rounded-base bg-[#1f355c] text-[#ffffff]`,
    "aria-label": imageOnly ? promo.title : undefined,
  }
  const content = (
    <>
      {promo.image && (
        // eslint-disable-next-line @next/next/no-img-element -- puede venir de cualquier dominio
        <img src={promo.image} alt="" className="absolute inset-0 h-full w-full object-cover" />
      )}
      {!imageOnly && (
        <span className="relative flex flex-col items-start gap-2 bg-gradient-to-t from-[rgba(0,0,0,0.75)] to-transparent p-3 pt-16">
          <strong className="text-lg leading-tight">{promo.title}</strong>
          {promo.text && <span className="txt-small">{promo.text}</span>}
          <span className="rounded-base bg-[#ffffff] px-3 py-2 txt-small-plus text-[#16181d]">
            {promo.button_text || button}
          </span>
        </span>
      )}
    </>
  )
  return /^https?:/.test(link) ? (
    <a href={link} {...props}>{content}</a>
  ) : (
    <LocalizedClientLink href={link} {...props}>{content}</LocalizedClientLink>
  )
}

/** Las tarjetas activas, ya armadas, para mezclar en un listado. */
export const getPromoCards = async (region: HttpTypes.StoreRegion): Promise<PromoCard[]> => {
  const promos = await listPromos()
  if (!promos.length) return []
  const ids = promos.flatMap((p) => p.product_id ?? [])
  const [{ heroButton }, products] = await Promise.all([
    getStoreConfig(),
    ids.length
      ? listProducts({ regionId: region.id, queryParams: { id: ids, limit: ids.length } }).then(
          (r) => r.response.products
        )
      : [],
  ])
  return promos.flatMap((promo): PromoCard[] => {
    const key = `promo-${promo.id}`
    if (!promo.product_id) {
      return [{ key, node: <NoticeCard promo={promo} button={heroButton} /> }]
    }
    // Producto borrado o sin publicar: la tarjeta no se muestra.
    const product = products.find((p) => p.id === promo.product_id)
    return product
      ? [{ key, handle: product.handle!, node: <ProductPreview product={product} region={region} badge="Destacado" /> }]
      : []
  })
}
