// Mismos nombres que usa el backend para sacar el código de Correo Argentino.
export const PROVINCES = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
]

type Address = {
  address_1?: string | null
  metadata?: Record<string, unknown> | null
}

// Las direcciones guardadas en la cuenta no traen el número aparte.
export function splitStreet(address?: Address | null) {
  const meta = address?.metadata ?? {}
  if (meta.street_name) {
    return { street: String(meta.street_name), number: String(meta.street_number ?? "") }
  }
  const line = (address?.address_1 ?? "").trim()
  const match = line.match(/^(.*\S)\s+(\d+\w?)$/)
  return match ? { street: match[1], number: match[2] } : { street: line, number: "" }
}
