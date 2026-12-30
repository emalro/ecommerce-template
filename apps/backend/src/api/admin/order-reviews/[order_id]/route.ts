import { AuthenticatedMedusaRequest, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { ordersToReview } from "../../../../lib/order-risk"
import { ORDER_REVIEW_MODULE } from "../../../../modules/order-review"
import OrderReviewModuleService from "../../../../modules/order-review/service"
import { ReviewAction, saveOrderReviewWorkflow } from "../../../../workflows/save-order-review"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: OrderReviewModuleService = req.scope.resolve(ORDER_REVIEW_MODULE)
  const [review] = await service.listOrderReviews({ order_id: req.params.order_id })
  const flagged = (await ordersToReview(req.scope)).find((o) => o.id === req.params.order_id)
  res.json({ review: review ?? null, reasons: flagged?.reasons ?? [] })
}

export async function POST(req: AuthenticatedMedusaRequest<{ action: ReviewAction }>, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["id"], filters: { id: req.params.order_id } })
  if (!data[0]) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe el pedido")
  const user = await req.scope.resolve(Modules.USER).retrieveUser(req.auth_context.actor_id)
  await saveOrderReviewWorkflow(req.scope).run({
    input: { order_id: req.params.order_id, action: req.validatedBody.action, by: user.email },
  })
  res.json({ ok: true })
}
