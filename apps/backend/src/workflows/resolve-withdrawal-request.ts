import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { WITHDRAWAL_MODULE } from "../modules/withdrawal"
import WithdrawalModuleService from "../modules/withdrawal/service"

const resolveWithdrawalRequestStep = createStep(
  "resolve-withdrawal-request",
  async (id: string, { container }) => {
    const service: WithdrawalModuleService = container.resolve(WITHDRAWAL_MODULE)
    await service.updateWithdrawalRequests({ id, resolved_at: new Date() })
    return new StepResponse(id)
  }
)

export const resolveWithdrawalRequestWorkflow = createWorkflow(
  "resolve-withdrawal-request",
  (id: string) => new WorkflowResponse(resolveWithdrawalRequestStep(id))
)
