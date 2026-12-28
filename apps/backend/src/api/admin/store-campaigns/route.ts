import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { STORE_CAMPAIGN_MODULE } from "../../../modules/store-campaign"
import StoreCampaignModuleService from "../../../modules/store-campaign/service"
import { CampaignInput, saveStoreCampaignWorkflow } from "../../../workflows/save-store-campaign"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service: StoreCampaignModuleService = req.scope.resolve(STORE_CAMPAIGN_MODULE)
  // shortcut: hasta 500 campañas sin paginar; alcanza para años de uso.
  res.json({
    campaigns: await service.listStoreCampaigns({}, { take: 500, order: { created_at: "ASC" } }),
  })
}

export async function POST(req: AuthenticatedMedusaRequest<CampaignInput>, res: MedusaResponse) {
  const { result } = await saveStoreCampaignWorkflow(req.scope).run({ input: req.validatedBody })
  res.json({ campaign: result })
}
