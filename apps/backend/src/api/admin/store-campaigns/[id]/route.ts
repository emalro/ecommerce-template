import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deleteStoreCampaignWorkflow } from "../../../../workflows/delete-store-campaign"
import { CampaignInput, saveStoreCampaignWorkflow } from "../../../../workflows/save-store-campaign"

export async function POST(req: AuthenticatedMedusaRequest<CampaignInput>, res: MedusaResponse) {
  const { result } = await saveStoreCampaignWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  })
  res.json({ campaign: result })
}

export async function DELETE(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await deleteStoreCampaignWorkflow(req.scope).run({ input: req.params.id })
  res.json({ id: req.params.id, deleted: true })
}
