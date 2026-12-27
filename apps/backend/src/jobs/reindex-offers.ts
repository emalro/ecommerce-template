import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { changedSince } from "../lib/temporary-offers"

/**
 * Las listas de precios no emiten eventos: sin esto, el listado de productos
 * sigue mostrando una oferta vencida (o no muestra una nueva).
 */
export default async function reindexOffers(container: MedusaContainer) {
  const lists = await container.resolve(Modules.PRICING).listPriceLists({}, { take: 100 })
  if (changedSince(lists, 2 * 60 * 1000)) {
    await container.resolve(Modules.SEARCH).reindex()
  }
}

export const config = { name: "reindex-offers", schedule: "* * * * *" }
