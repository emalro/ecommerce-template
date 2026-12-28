import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { liveCampaigns } from "../../../lib/live-campaigns"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.json({ campaigns: await liveCampaigns(req.scope) })
}
