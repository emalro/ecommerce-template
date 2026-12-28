import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { priceListProductIds } from "../../../lib/live-campaigns"
import { STORE_CAMPAIGN_MODULE } from "../../../modules/store-campaign"
import StoreCampaignModuleService from "../../../modules/store-campaign/service"
import { CampaignInput, saveStoreCampaignWorkflow } from "../../../workflows/save-store-campaign"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service: StoreCampaignModuleService = req.scope.resolve(STORE_CAMPAIGN_MODULE)
  // shortcut: hasta 500 campañas sin paginar; alcanza para años de uso.
  const campaigns = await service.listStoreCampaigns({}, { take: 500, order: { created_at: "ASC" } })
  res.json({
    campaigns: await Promise.all(
      campaigns.map(async (c) => ({
        ...c,
        product_count: c.price_list_id ? (await priceListProductIds(req.scope, c.price_list_id)).length : null,
      }))
    ),
  })
}

export async function POST(req: AuthenticatedMedusaRequest<CampaignInput>, res: MedusaResponse) {
  const { result } = await saveStoreCampaignWorkflow(req.scope).run({ input: req.validatedBody })
  res.json({ campaign: result })
}
