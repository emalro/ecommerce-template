import { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { ordersToReview } from "./order-risk"

// Un pedido marcado no se prepara hasta que alguien lo apruebe.
export async function requireOrderReview(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const flagged = await ordersToReview(req.scope)
  if (!flagged.some((o) => o.id === req.params.id)) return next()
  next(new MedusaError(MedusaError.Types.NOT_ALLOWED, `Este pedido espera revisión. Aprobalo en Pedidos > Para revisar antes de prepararlo.`))
}
