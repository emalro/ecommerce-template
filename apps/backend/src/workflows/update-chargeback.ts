import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { Result } from "../lib/chargeback"
import { CHARGEBACK_MODULE } from "../modules/chargeback"
import ChargebackModuleService from "../modules/chargeback/service"

type Input = { id: string; result: Result }

const updateChargebackStep = createStep(
  "update-chargeback",
  async (input: Input, { container }) => {
    const service: ChargebackModuleService = container.resolve(CHARGEBACK_MODULE)
    const previous = await service.retrieveChargeback(input.id)
    await service.updateChargebacks(input)
    return new StepResponse(null, { id: input.id, result: previous.result })
  },
  async (previous, { container }) => {
    if (!previous) return
    const service: ChargebackModuleService = container.resolve(CHARGEBACK_MODULE)
    await service.updateChargebacks(previous)
  }
)

export const updateChargebackWorkflow = createWorkflow("update-chargeback", (input: Input) =>
  new WorkflowResponse(updateChargebackStep(input))
)
