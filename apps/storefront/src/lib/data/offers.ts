import { sdk } from "@lib/config"
import { getProductPrice } from "@lib/util/get-product-price"
import { listCatalog } from "./catalog"

/** Productos con precio de oferta (listas de precios del panel), de mayor a menor descuento. */
export const listOffers = async (regionId: string) => {
  const products = await listCatalog(regionId)

  return products
    .map((product) => ({ product, price: getProductPrice({ product }).cheapestPrice }))
    .filter(({ price }) => price?.price_type === "sale")
    .sort((a, b) => Number(b.price!.percentage_diff) - Number(a.price!.percentage_diff))
    .map(({ product }) => product)
}

/** Listas de precios vigentes con fecha de fin: id -> vencimiento. */
export const listTemporaryOffers = async () => {
  const { price_lists } = await sdk.client
    .fetch<{ price_lists: { id: string; ends_at: string }[] }>("/store/temporary-offers", {
      next: { revalidate: 60 },
    })
    .catch(() => ({ price_lists: [] }))

  return new Map(price_lists.map((list) => [list.id, list.ends_at]))
}
