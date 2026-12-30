import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { Kind } from "../lib/delivery-proof"
import { DELIVERY_PROOF_MODULE } from "../modules/delivery-proof"
import DeliveryProofModuleService from "../modules/delivery-proof/service"

type Input = { order_id: string; kind: Kind; filename: string; mime_type: string; content: string }

const saveStep = createStep(
  "save-delivery-proof",
  async (input: Input, { container }) => {
    const service: DeliveryProofModuleService = container.resolve(DELIVERY_PROOF_MODULE)
    const proof = await service.createDeliveryProofs(input)
    return new StepResponse({ id: proof.id }, proof.id)
  },
  async (id, { container }) => {
    if (!id) return
    const service: DeliveryProofModuleService = container.resolve(DELIVERY_PROOF_MODULE)
    await service.deleteDeliveryProofs(id)
  }
)

// Sin borrado desde el panel: Mercado Pago pide conservar los comprobantes al menos un año.
export const saveDeliveryProofWorkflow = createWorkflow("save-delivery-proof", (input: Input) =>
  new WorkflowResponse(saveStep(input))
)
