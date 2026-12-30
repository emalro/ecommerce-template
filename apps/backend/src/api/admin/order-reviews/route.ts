import { AuthenticatedMedusaRequest, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { updateStoresWorkflow } from "@medusajs/medusa/core-flows"
import { ordersToReview, riskRules } from "../../../lib/order-risk"
import type { RiskRules } from "../../../lib/risk"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { rules } = await riskRules(req.scope)
  res.json({ orders: await ordersToReview(req.scope), rules })
}

export async function POST(req: AuthenticatedMedusaRequest<RiskRules>, res: MedusaResponse) {
  const { store } = await riskRules(req.scope)
  await updateStoresWorkflow(req.scope).run({
    input: { selector: { id: store.id }, update: { metadata: { ...store.metadata, risk_rules: req.validatedBody } } },
  })
  res.json({ rules: req.validatedBody })
}
