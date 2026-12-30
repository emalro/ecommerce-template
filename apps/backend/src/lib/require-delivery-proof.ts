import { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { uncollectedCash } from "./cash"
import { DELIVERY_PROOF_MODULE } from "../modules/delivery-proof"
import DeliveryProofModuleService from "../modules/delivery-proof/service"
import { deliveryMethod, FULFILLMENT_FIELDS, KINDS, missingProofs } from "./delivery-proof"

// Corta el "marcar como entregado" del panel si todavía no se cargó el comprobante.
// shortcut: los archivos son por pedido; atarlos a cada envío si se despacha en partes.
export async function requireDeliveryProof(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "payment_collections.payments.*", ...FULFILLMENT_FIELDS],
    filters: { id: req.params.id },
  })
  const fulfillment = (data[0] as any)?.fulfillments?.find((f: any) => f.id === req.params.fulfillment_id)
  if (!fulfillment) return next() // que responda Medusa con su propio error
  if (uncollectedCash(data[0])) {
    return next(new MedusaError(MedusaError.Types.NOT_ALLOWED, "Antes de marcarlo entregado, confirmá el cobro en efectivo."))
  }
  const service: DeliveryProofModuleService = req.scope.resolve(DELIVERY_PROOF_MODULE)
  const proofs = await service.listDeliveryProofs({ order_id: req.params.id }, { select: ["kind"] })
  const missing = missingProofs(deliveryMethod(fulfillment), proofs.map((p) => p.kind))
  if (!missing.length) return next()
  const names = missing.map((kind) => KINDS[kind].toLowerCase()).join(" y ")
  next(new MedusaError(MedusaError.Types.NOT_ALLOWED, `Antes de marcarlo entregado, subí: ${names}. Está en "Entrega", en este pedido.`))
}
