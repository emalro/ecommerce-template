import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { STORE_CAMPAIGN_MODULE } from "../modules/store-campaign"
import StoreCampaignModuleService from "../modules/store-campaign/service"
import { campaignState } from "./campaigns"

/** Las que se ven ahora en la tienda, en el orden en que se crearon. */
export const liveCampaigns = async (scope: MedusaContainer) => {
  const service: StoreCampaignModuleService = scope.resolve(STORE_CAMPAIGN_MODULE)
  const campaigns = await service.listStoreCampaigns({}, { take: 500, order: { created_at: "ASC" } })
  return campaigns.filter((c) => campaignState(c) === "live")
}

export const priceListProductIds = async (scope: MedusaContainer, priceListId: string) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "price_list",
    fields: ["prices.price_set.variant.product_id"],
    filters: { id: priceListId },
  })
  const prices: any[] = data[0]?.prices ?? []
  return [...new Set<string>(prices.map((p) => p.price_set?.variant?.product_id).filter(Boolean))]
}
