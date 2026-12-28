import { MedusaContainer } from "@medusajs/framework/types"
import { STORE_CAMPAIGN_MODULE } from "../modules/store-campaign"
import StoreCampaignModuleService from "../modules/store-campaign/service"
import { campaignState } from "./campaigns"

/** Las que se ven ahora en la tienda, en el orden en que se crearon. */
export const liveCampaigns = async (scope: MedusaContainer) => {
  const service: StoreCampaignModuleService = scope.resolve(STORE_CAMPAIGN_MODULE)
  const campaigns = await service.listStoreCampaigns({}, { take: 500, order: { created_at: "ASC" } })
  return campaigns.filter((c) => campaignState(c) === "live")
}
