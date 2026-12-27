import { sdk } from "@lib/config"
import { getProductPrice } from "@lib/util/get-product-price"
import { listProducts } from "./products"

/** Productos con precio de oferta (listas de precios del panel), de mayor a menor descuento. */
export const listOffers = async (regionId: string) => {
  // shortcut: mira los primeros 100 productos; con un catálogo más grande, filtrar en el backend.
  const { response } = await listProducts({ regionId, queryParams: { limit: 100 } })

  return response.products
    .map((product) => ({ product, price: getProductPrice({ product }).cheapestPrice }))
    .filter(({ price }) => price?.price_type === "sale")
    .sort((a, b) => Number(b.price!.percentage_diff) - Number(a.price!.percentage_diff))
    .map(({ product }) => product)
}

/** Listas de precios que vencen en las próximas 24 horas: id -> vencimiento. */
export const listDailyOffers = async () => {
  const { price_lists } = await sdk.client
    .fetch<{ price_lists: { id: string; ends_at: string }[] }>("/store/daily-offers", {
      next: { revalidate: 60 },
    })
    .catch(() => ({ price_lists: [] }))

  return new Map(price_lists.map((list) => [list.id, list.ends_at]))
}
