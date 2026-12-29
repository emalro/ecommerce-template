import { MedusaError } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updatePriceListsWorkflow } from "@medusajs/medusa/core-flows"
import { campaignState, listTakenBy } from "../lib/campaigns"
import { STORE_CAMPAIGN_MODULE } from "../modules/store-campaign"
import StoreCampaignModuleService from "../modules/store-campaign/service"

export type CampaignInput = {
  id?: string
  title: string
  text?: string | null
  button_text?: string | null
  image?: string | null
  image_mobile?: string | null
  category_id?: string | null
  link?: string | null
  starts_at?: string | null
  ends_at?: string | null
  paused?: boolean
  show_countdown?: boolean
  price_list_id?: string | null
  placement?: "carousel" | "listing"
  product_id?: string | null
  image_only?: boolean
}

const toModel = ({ starts_at, ends_at, ...rest }: CampaignInput) => ({
  ...rest,
  starts_at: starts_at ? new Date(starts_at) : null,
  ends_at: ends_at ? new Date(ends_at) : null,
})

const saveStep = createStep(
  "save-store-campaign",
  async (input: CampaignInput, { container }) => {
    const service: StoreCampaignModuleService = container.resolve(STORE_CAMPAIGN_MODULE)
    const all = await service.listStoreCampaigns({}, { take: 500 })
    const previous = input.id ? all.find((c) => c.id === input.id) : undefined
    if (input.id && !previous) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "La campaña no existe")
    }
    const taken = input.price_list_id && listTakenBy(all, input.price_list_id, input.id)
    if (taken && campaignState(toModel(input)) !== "ended") {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Esa lista de precios ya la usa la campaña "${taken.title}"`
      )
    }
    const campaign = previous
      ? await service.updateStoreCampaigns({ ...toModel(input), id: previous.id })
      : await service.createStoreCampaigns(toModel(input))
    return new StepResponse(
      { campaign, previousListId: previous?.price_list_id ?? null },
      { id: campaign.id, previous }
    )
  },
  async (undo, { container }) => {
    if (!undo) return
    const service: StoreCampaignModuleService = container.resolve(STORE_CAMPAIGN_MODULE)
    if (!undo.previous) return service.deleteStoreCampaigns(undo.id)
    const { created_at, updated_at, deleted_at, ...data } = undo.previous
    await service.updateStoreCampaigns(data)
  }
)

export const saveStoreCampaignWorkflow = createWorkflow(
  "save-store-campaign",
  (input: CampaignInput) => {
    const saved = saveStep(input)
    // La lista toma las fechas de la campaña; la que se desvincula queda en borrador.
    const lists = transform({ input, saved }, ({ input, saved }) => {
      const updates: any[] = []
      if (input.price_list_id) {
        updates.push({
          id: input.price_list_id,
          starts_at: input.starts_at ?? null,
          ends_at: input.ends_at ?? null,
          status: input.paused ? "draft" : "active",
        })
      }
      if (saved.previousListId && saved.previousListId !== input.price_list_id) {
        updates.push({ id: saved.previousListId, status: "draft" })
      }
      return updates
    })
    when({ lists }, ({ lists }) => lists.length > 0).then(() => {
      updatePriceListsWorkflow.runAsStep({ input: { price_lists_data: lists } })
    })
    return new WorkflowResponse(transform({ saved }, ({ saved }) => saved.campaign))
  }
)
