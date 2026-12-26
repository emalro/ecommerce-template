import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { resolveWithdrawalRequestWorkflow } from "../../../../workflows/resolve-withdrawal-request"

// Marca la solicitud como resuelta; el reintegro se hace desde el pedido.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  await resolveWithdrawalRequestWorkflow(req.scope).run({ input: req.params.id })
  res.json({ ok: true })
}
