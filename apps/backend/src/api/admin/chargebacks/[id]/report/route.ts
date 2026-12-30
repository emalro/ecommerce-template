import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { chargebackFile } from "../../../../../lib/chargeback-file"
import { chargebackReport } from "../../../../../lib/chargeback-report"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const html = chargebackReport(await chargebackFile(req.scope, req.params.id))
  res.setHeader("Content-Type", "text/html; charset=utf-8")
  res.setHeader("Cache-Control", "private, no-store")
  res.send(html)
}
