import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { randomBytes } from "node:crypto"
import { WITHDRAWAL_MODULE } from "../modules/withdrawal"
import WithdrawalModuleService from "../modules/withdrawal/service"

export type WithdrawalInput = {
  name: string
  email: string
  order_number: string
  message?: string
}

// No se valida contra los pedidos a propósito: la norma no permite trabar la solicitud.
const createWithdrawalRequestStep = createStep(
  "create-withdrawal-request",
  async (input: WithdrawalInput, { container }) => {
    const service: WithdrawalModuleService = container.resolve(WITHDRAWAL_MODULE)
    const request = await service.createWithdrawalRequests({
      ...input,
      code: `ARR-${randomBytes(4).toString("hex").toUpperCase()}`,
    })
    return new StepResponse(request, request.id)
  },
  async (id, { container }) => {
    if (id) {
      const service: WithdrawalModuleService = container.resolve(WITHDRAWAL_MODULE)
      await service.deleteWithdrawalRequests(id)
    }
  }
)

export const createWithdrawalRequestWorkflow = createWorkflow(
  "create-withdrawal-request",
  (input: WithdrawalInput) => new WorkflowResponse(createWithdrawalRequestStep(input))
)
