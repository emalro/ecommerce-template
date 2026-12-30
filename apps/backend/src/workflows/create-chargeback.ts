import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { Reason } from "../lib/chargeback"
import { CHARGEBACK_MODULE } from "../modules/chargeback"
import ChargebackModuleService from "../modules/chargeback/service"

type Input = { order_id: string; case_number: string; reason: Reason; amount: number; due_at: Date; created_by: string }

const createChargebackStep = createStep(
  "create-chargeback",
  async (input: Input, { container }) => {
    const service: ChargebackModuleService = container.resolve(CHARGEBACK_MODULE)
    const chargeback = await service.createChargebacks(input)
    return new StepResponse({ id: chargeback.id }, chargeback.id)
  },
  async (id, { container }) => {
    if (!id) return
    const service: ChargebackModuleService = container.resolve(CHARGEBACK_MODULE)
    await service.deleteChargebacks(id)
  }
)

export const createChargebackWorkflow = createWorkflow("create-chargeback", (input: Input) =>
  new WorkflowResponse(createChargebackStep(input))
)
