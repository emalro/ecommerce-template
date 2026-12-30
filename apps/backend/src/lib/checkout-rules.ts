// Qué se le exige al comprador. Activo salvo que se destilde en Ajustes > Apariencia y ventas.
type Cart = {
  region?: { metadata?: Record<string, unknown> | null } | null
  shipping_address?: { phone?: string | null; metadata?: Record<string, unknown> | null } | null
  metadata?: Record<string, unknown> | null
}

const required = (cart: Cart, key: "require_dni" | "require_phone" | "require_terms") =>
  cart.region?.metadata?.[key] !== "false"

const digits = (value: unknown) => String(value ?? "").replace(/\D/g, "").length

export function missingBuyerData(cart: Cart) {
  const missing: string[] = []
  const dni = digits(cart.shipping_address?.metadata?.dni)
  if (required(cart, "require_dni") && (dni < 7 || dni > 8)) missing.push("el DNI")
  if (required(cart, "require_phone") && digits(cart.shipping_address?.phone) < 8) missing.push("el teléfono")
  return missing
}

export const missingTerms = (cart: Cart) =>
  required(cart, "require_terms") && !cart.metadata?.terms_accepted_at
