// Qué hay que guardar para marcar un pedido como entregado, según cómo sale.
export type Method = "pickup" | "courier" | "own"
export type Kind = "receipt" | "slip" | "screenshot"

export const MAX_PROOF_MB = 5

export const KINDS: Record<Kind, string> = {
  receipt: "Comprobante firmado",
  slip: "Guía del correo",
  screenshot: "Captura de la entrega",
}

export const REQUIRED: Record<Method, Kind[]> = {
  pickup: ["receipt"],
  own: ["receipt"],
  courier: ["slip", "screenshot"],
}

export const METHODS: Record<Method, string> = {
  pickup: "Retiro en el local",
  own: "Entrega propia o mensajería",
  courier: "Envío por correo",
}

type Fulfillment = {
  provider_id?: string | null
  labels?: { tracking_number?: string | null }[] | null
  shipping_option?: { service_zone?: { fulfillment_set?: { type?: string | null } | null } | null } | null
}

// Con número de seguimiento se toma como correo, aunque la opción sea manual.
export function deliveryMethod(f: Fulfillment): Method {
  if (f.shipping_option?.service_zone?.fulfillment_set?.type === "pickup") return "pickup"
  const tracked = f.labels?.some((l) => l.tracking_number)
  return tracked || f.provider_id?.includes("correo") ? "courier" : "own"
}

export const missingProofs = (method: Method, loaded: string[]) =>
  REQUIRED[method].filter((kind) => !loaded.includes(kind))

/** El tipo sale del contenido: el nombre y el tipo que manda el navegador no alcanzan. */
export function sniffType(file: Buffer) {
  const starts = (hex: string) => file.subarray(0, hex.length / 2).toString("hex") === hex
  if (starts("25504446")) return "application/pdf"
  if (starts("ffd8ff")) return "image/jpeg"
  if (starts("89504e470d0a1a0a")) return "image/png"
  return null
}

export const FULFILLMENT_FIELDS = [
  "fulfillments.id",
  "fulfillments.canceled_at",
  "fulfillments.provider_id",
  "fulfillments.labels.tracking_number",
  "fulfillments.shipping_option.service_zone.fulfillment_set.type",
]
