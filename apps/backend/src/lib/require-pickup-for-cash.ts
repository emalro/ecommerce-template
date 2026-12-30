import { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { isCash } from "./cash"

const rejected = () =>
  new MedusaError(MedusaError.Types.NOT_ALLOWED, "El efectivo es solo para retiro en el local. Elegí otro medio de pago.")

async function isPickup(req: MedusaRequest, methods: any[] | undefined) {
  const ids = (methods ?? []).map((m) => m?.shipping_option_id).filter(Boolean)
  if (!ids.length) return false
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "shipping_option",
    fields: ["service_zone.fulfillment_set.type"],
    filters: { id: ids },
  })
  return data.length > 0 && data.every((o: any) => o.service_zone?.fulfillment_set?.type === "pickup")
}

export async function cashSessionNeedsPickup(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  if (!isCash((req.body as { provider_id?: string })?.provider_id)) return next()
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart_payment_collection",
    fields: ["cart.shipping_methods.shipping_option_id"],
    filters: { payment_collection_id: req.params.id },
  })
  next((await isPickup(req, (data[0] as any)?.cart?.shipping_methods)) ? undefined : rejected())
}

// Se repite al confirmar: el comprador puede cambiar el envío después de elegir el pago.
export async function cashCartNeedsPickup(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: ["shipping_methods.shipping_option_id", "payment_collection.payment_sessions.provider_id"],
    filters: { id: req.params.id },
  })
  const cart = data[0] as any
  const cash = cart?.payment_collection?.payment_sessions?.some((s: any) => isCash(s?.provider_id))
  next(!cash || (await isPickup(req, cart.shipping_methods)) ? undefined : rejected())
}
