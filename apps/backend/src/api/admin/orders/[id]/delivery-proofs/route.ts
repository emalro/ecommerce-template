import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { deliveryMethod, FULFILLMENT_FIELDS, Kind, MAX_PROOF_MB, REQUIRED, sniffType } from "../../../../../lib/delivery-proof"
import { DELIVERY_PROOF_MODULE } from "../../../../../modules/delivery-proof"
import DeliveryProofModuleService from "../../../../../modules/delivery-proof/service"
import { saveDeliveryProofWorkflow } from "../../../../../workflows/save-delivery-proof"

const findOrder = async (req: MedusaRequest) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", ...FULFILLMENT_FIELDS],
    filters: { id: req.params.id },
  })
  if (!data[0]) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe el pedido")
  return data[0] as any
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const order = await findOrder(req)
  const service: DeliveryProofModuleService = req.scope.resolve(DELIVERY_PROOF_MODULE)
  const proofs = await service.listDeliveryProofs(
    { order_id: order.id },
    { select: ["id", "kind", "filename", "created_at"], order: { created_at: "DESC" } }
  )
  const methods = (order.fulfillments ?? []).filter((f: any) => !f.canceled_at).map(deliveryMethod)
  res.json({ proofs, methods: [...new Set(methods)], required: REQUIRED })
}

export async function POST(
  req: MedusaRequest<{ kind: Kind; filename: string; content: string }>,
  res: MedusaResponse
) {
  const order = await findOrder(req)
  const { kind, filename, content } = req.validatedBody as { kind: Kind; filename: string; content: string }
  const file = Buffer.from(content, "base64")
  const mime_type = sniffType(file)
  if (!mime_type || file.length > MAX_PROOF_MB * 1024 * 1024) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Subí un PDF, JPG o PNG de hasta ${MAX_PROOF_MB} MB`)
  }
  const { result } = await saveDeliveryProofWorkflow(req.scope).run({
    input: { order_id: order.id, kind, filename, mime_type, content: file.toString("base64") },
  })
  res.status(201).json(result)
}
