import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { liveCampaigns, priceListProductIds } from "../../../../lib/live-campaigns"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const campaign = (await liveCampaigns(req.scope)).find((c) => c.id === req.params.id)
  if (!campaign) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "La campaña no está activa")
  }
  const product_ids = campaign.price_list_id
    ? await priceListProductIds(req.scope, campaign.price_list_id)
    : []
  res.json({ campaign, product_ids })
}
