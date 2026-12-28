import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updatePriceListsWorkflow } from "@medusajs/medusa/core-flows"
import { STORE_CAMPAIGN_MODULE } from "../modules/store-campaign"
import StoreCampaignModuleService from "../modules/store-campaign/service"

const deleteStep = createStep(
  "delete-store-campaign",
  async (id: string, { container }) => {
    const service: StoreCampaignModuleService = container.resolve(STORE_CAMPAIGN_MODULE)
    const campaign = await service.retrieveStoreCampaign(id)
    await service.softDeleteStoreCampaigns(id)
    return new StepResponse(campaign.price_list_id, id)
  },
  async (id, { container }) => {
    const service: StoreCampaignModuleService = container.resolve(STORE_CAMPAIGN_MODULE)
    if (id) await service.restoreStoreCampaigns(id)
  }
)

export const deleteStoreCampaignWorkflow = createWorkflow(
  "delete-store-campaign",
  (id: string) => {
    const priceListId = deleteStep(id)
    // Sin campaña, su descuento no tiene que seguir corriendo.
    when({ priceListId }, ({ priceListId }) => !!priceListId).then(() => {
      const data = transform({ priceListId }, ({ priceListId }) => [
        { id: priceListId as string, status: "draft" as any },
      ])
      updatePriceListsWorkflow.runAsStep({ input: { price_lists_data: data } })
    })
    return new WorkflowResponse(priceListId)
  }
)
