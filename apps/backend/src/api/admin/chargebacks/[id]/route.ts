import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Result } from "../../../../lib/chargeback"
import { chargebackFile } from "../../../../lib/chargeback-file"
import { updateChargebackWorkflow } from "../../../../workflows/update-chargeback"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const { chargeback, order, sections, proofs } = await chargebackFile(req.scope, req.params.id)
  res.json({
    chargeback,
    order,
    sections,
    proofs: proofs.map(({ id, filename }) => ({ id, filename })),
    // Mercado Pago admite 10 MB en total.
    bytes: proofs.reduce((sum, p) => sum + Math.floor((p.content.length * 3) / 4), 0),
  })
}

export async function POST(req: MedusaRequest<{ result: Result }>, res: MedusaResponse) {
  await updateChargebackWorkflow(req.scope).run({ input: { id: req.params.id, result: req.validatedBody.result } })
  res.json({ ok: true })
}
