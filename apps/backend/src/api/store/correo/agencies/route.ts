import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { provinceCode } from "../../../../lib/correo/address"
import { agencies } from "../../../../lib/correo/client"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const code = provinceCode(String(req.query.province ?? ""))
  if (!code || !process.env.MICORREO_USER) {
    res.json({ agencies: [] })
    return
  }
  res.json({ agencies: await agencies(code) })
}
