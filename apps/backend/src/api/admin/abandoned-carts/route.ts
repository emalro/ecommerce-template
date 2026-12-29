import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { listAbandonedCarts } from "../../../lib/abandoned-carts"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ carts: await listAbandonedCarts(req.scope) })
}
