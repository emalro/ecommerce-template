import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { liveCampaigns } from "../../../../lib/live-campaigns"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const campaign = (await liveCampaigns(req.scope)).find((c) => c.id === req.params.id)
  if (!campaign) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "La campaña no está activa")
  }
  let product_ids: string[] = []
  if (campaign.price_list_id) {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "price_list",
      fields: ["prices.price_set.variant.product_id"],
      filters: { id: campaign.price_list_id },
    })
    const prices: any[] = data[0]?.prices ?? []
    product_ids = [...new Set<string>(prices.map((p) => p.price_set?.variant?.product_id).filter(Boolean))]
  }
  res.json({ campaign, product_ids })
}
