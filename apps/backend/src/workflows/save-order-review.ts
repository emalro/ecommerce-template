import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { ORDER_REVIEW_MODULE } from "../modules/order-review"
import OrderReviewModuleService from "../modules/order-review/service"

export type ReviewAction = "approve" | "dispute" | "undispute"
type Input =
  | { order_id: string; action: ReviewAction; by: string }
  | { order_id: string; action: "card_holder"; card_holder: string }

const changes = (input: Input) => {
  if (input.action === "card_holder") return { card_holder: input.card_holder }
  const { action, by } = input
  if (action === "approve") return { approved_at: new Date(), approved_by: by }
  if (action === "undispute") return { disputed_at: null, disputed_by: null }
  // Un desconocimiento posterior anula la aprobación.
  return { disputed_at: new Date(), disputed_by: by, approved_at: null, approved_by: null }
}

type Undo = {
  created?: string
  previous?: { id: string; approved_at: Date | null; approved_by: string | null; disputed_at: Date | null; disputed_by: string | null; card_holder: string | null }
}

const saveStep = createStep(
  "save-order-review",
  async (input: Input, { container }) => {
    const service: OrderReviewModuleService = container.resolve(ORDER_REVIEW_MODULE)
    const [previous] = await service.listOrderReviews({ order_id: input.order_id })
    if (previous) {
      await service.updateOrderReviews({ id: previous.id, ...changes(input) })
      return new StepResponse(null, { previous, created: "" } as Undo)
    }
    const created = await service.createOrderReviews({ order_id: input.order_id, ...changes(input) })
    return new StepResponse(null, { created: created.id } as Undo)
  },
  async (undo, { container }) => {
    if (!undo) return
    const service: OrderReviewModuleService = container.resolve(ORDER_REVIEW_MODULE)
    if (undo.previous) {
      const { id, approved_at, approved_by, disputed_at, disputed_by, card_holder } = undo.previous
      await service.updateOrderReviews({ id, approved_at, approved_by, disputed_at, disputed_by, card_holder })
    } else {
      await service.deleteOrderReviews(undo.created!)
    }
  }
)

export const saveOrderReviewWorkflow = createWorkflow("save-order-review", (input: Input) =>
  new WorkflowResponse(saveStep(input))
)
