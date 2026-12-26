// Códigos de provincia de Correo Argentino. La tienda guarda el nombre (mismo listado).
export const PROVINCES: Record<string, string> = {
  A: "Salta",
  B: "Buenos Aires",
  C: "Ciudad Autónoma de Buenos Aires",
  D: "San Luis",
  E: "Entre Ríos",
  F: "La Rioja",
  G: "Santiago del Estero",
  H: "Chaco",
  J: "San Juan",
  K: "Catamarca",
  L: "La Pampa",
  M: "Mendoza",
  N: "Misiones",
  P: "Formosa",
  Q: "Neuquén",
  R: "Río Negro",
  S: "Santa Fe",
  T: "Tucumán",
  U: "Chubut",
  V: "Tierra del Fuego",
  W: "Corrientes",
  X: "Córdoba",
  Y: "Jujuy",
  Z: "Santa Cruz",
}

export const provinceCode = (name?: string | null) =>
  Object.keys(PROVINCES).find((code) => PROVINCES[code] === name)

type Address = {
  address_1?: string | null
  metadata?: Record<string, unknown> | null
}

// Las direcciones guardadas en la cuenta no traen calle y número por separado.
export function streetParts(address: Address) {
  const meta = address.metadata ?? {}
  const text = (key: string) => String(meta[key] ?? "").trim()
  if (text("street_name") && text("street_number")) {
    return { streetName: text("street_name"), streetNumber: text("street_number") }
  }
  const match = (address.address_1 ?? "").trim().match(/^(.*\S)\s+(\d+\w?)$/)
  return match ? { streetName: match[1], streetNumber: match[2] } : undefined
}

// MiCorreo usa los 4 números; aceptamos también la letra y el CPA completo (S2000ABC).
export function postalCode(value?: string | null) {
  const text = (value ?? "").trim()
  return text.match(/^[a-z]?\s*(\d{4})\s*(?:[a-z]{3})?$/i)?.[1] ?? text
}
