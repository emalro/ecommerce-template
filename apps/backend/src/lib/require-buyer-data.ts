import { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { missingBuyerData, missingTerms } from "./checkout-rules"

const FIELDS = ["metadata", "region.metadata", "shipping_address.phone", "shipping_address.metadata"]

const reject = (message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message)

const check = (cart: any, next: MedusaNextFunction, terms: boolean) => {
  const missing = cart ? missingBuyerData(cart) : []
  if (missing.length) return next(reject(`Completá ${missing.join(" y ")} en la dirección de envío`))
  if (cart && terms && missingTerms(cart)) return next(reject("Falta aceptar los términos y condiciones"))
  next()
}

// Antes de cobrar: que nadie pague un pedido que después no se puede confirmar.
export async function requireDataToPay(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart_payment_collection",
    fields: FIELDS.map((field) => `cart.${field}`),
    filters: { payment_collection_id: req.params.id },
  })
  check((data[0] as any)?.cart, next, false)
}

export async function requireDataToComplete(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "cart", fields: FIELDS, filters: { id: req.params.id } })
  check(data[0], next, true)
}
