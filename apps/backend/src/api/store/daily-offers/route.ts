import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { endingToday } from "../../../lib/daily-offers"

// Solo id y vencimiento: los precios salen de /store/products, con sus reglas.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const pricing = req.scope.resolve(Modules.PRICING)
  const lists = await pricing.listPriceLists({ status: ["active"] as any }, { take: 100 })

  res.json({
    price_lists: endingToday(lists).map(({ id, ends_at }) => ({ id, ends_at })),
  })
}
