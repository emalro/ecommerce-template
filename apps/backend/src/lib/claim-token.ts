import { createHmac, timingSafeEqual } from "node:crypto"

// Enlace firmado para vincular un pedido: no se guarda nada en el pedido hasta que
// se acepta (una solicitud de transferencia de Medusa bloquea prepararlo y enviarlo).
const signature = (orderId: string, customerId: string, expires: number, secret: string) =>
  createHmac("sha256", secret)
    .update(`claim|${orderId}|${customerId}|${expires}`)
    .digest("base64url")

export const signClaim = (
  orderId: string,
  customerId: string,
  secret: string,
  expires = Date.now() + 7 * 24 * 60 * 60 * 1000
) => `${customerId}~${expires}~${signature(orderId, customerId, expires, secret)}`

/** Devuelve el cliente al que hay que vincular, o null si el enlace no vale. */
export function verifyClaim(orderId: string, token: string, secret: string, now = Date.now()) {
  const [customerId, expires, sent = ""] = token.split("~")
  if (!customerId || !(Number(expires) > now)) {
    return null
  }
  const a = Buffer.from(sent)
  const b = Buffer.from(signature(orderId, customerId, Number(expires), secret))
  return a.length === b.length && timingSafeEqual(a, b) ? customerId : null
}
