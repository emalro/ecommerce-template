import { HttpTypes } from "@medusajs/types"

// Mismas reglas que apps/backend/src/lib/checkout-rules.ts, que es el que las hace cumplir.
export const checkoutRules = (cart: HttpTypes.StoreCart | null) => {
  const on = (key: string) => cart?.region?.metadata?.[key] !== "false"
  return { dni: on("require_dni"), phone: on("require_phone"), terms: on("require_terms") }
}

export const missingBuyerData = (cart: HttpTypes.StoreCart | null) => {
  const rules = checkoutRules(cart)
  const digits = (value: unknown) => String(value ?? "").replace(/\D/g, "").length
  const dni = digits(cart?.shipping_address?.metadata?.dni)
  return (
    (rules.dni && (dni < 7 || dni > 8)) ||
    (rules.phone && digits(cart?.shipping_address?.phone) < 8)
  )
}
