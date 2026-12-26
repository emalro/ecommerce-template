import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { WITHDRAWAL_MODULE } from "../../../modules/withdrawal"
import WithdrawalModuleService from "../../../modules/withdrawal/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: WithdrawalModuleService = req.scope.resolve(WITHDRAWAL_MODULE)
  // shortcut: últimas 100 sin paginar; paginar si una tienda las supera.
  const requests = await service.listWithdrawalRequests(
    {},
    { order: { created_at: "DESC" }, take: 100 }
  )
  res.json({ requests })
}
