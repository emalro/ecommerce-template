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
