import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { DELIVERY_PROOF_MODULE } from "../../../../../../modules/delivery-proof"
import DeliveryProofModuleService from "../../../../../../modules/delivery-proof/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service: DeliveryProofModuleService = req.scope.resolve(DELIVERY_PROOF_MODULE)
  const [proof] = await service.listDeliveryProofs({ id: req.params.proof_id, order_id: req.params.id })
  if (!proof) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe el archivo")
  res.setHeader("Content-Type", proof.mime_type)
  res.setHeader("Content-Disposition", `inline; filename*=UTF-8''${encodeURIComponent(proof.filename)}`)
  res.setHeader("X-Content-Type-Options", "nosniff")
  res.setHeader("Cache-Control", "private, no-store")
  res.send(Buffer.from(proof.content, "base64"))
}
