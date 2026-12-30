// El expediente de un contracargo: qué se junta, en qué orden según el motivo y qué falta.
export const REASONS = {
  not_received: "Producto no recibido",
  unrecognized: "No reconoce la compra",
  not_as_described: "Producto distinto o con fallas",
  other: "Otro motivo",
}
export type Reason = keyof typeof REASONS

export const RESULTS = {
  open: "Por responder",
  submitted: "Respuesta enviada",
  won: "Ganado",
  lost: "Perdido",
  discarded: "Cargado por error",
}
export type Result = keyof typeof RESULTS

type SectionKey = "payment" | "buyer" | "terms" | "shipment" | "files" | "history" | "products"

// Primero lo que discute cada motivo.
const ORDER: Record<Reason, SectionKey[]> = {
  not_received: ["shipment", "files", "buyer", "payment", "terms", "history", "products"],
  unrecognized: ["history", "buyer", "terms", "payment", "shipment", "files", "products"],
  not_as_described: ["products", "terms", "files", "shipment", "buyer", "payment", "history"],
  other: ["payment", "buyer", "terms", "shipment", "files", "history", "products"],
}

export type Facts = {
  operation?: string
  captured_at?: string | null
  paid: number
  total: number
  currency: string
  buyer: { name: string; dni: string; email: string; phone: string; address: string }
  terms_at?: string | null
  method?: string
  tracking: string[]
  shipped_at?: string | null
  delivered_at?: string | null
  files: string[]
  missing_files: string[]
  history: string[]
  products: string[]
}

export type Section = { key: SectionKey; title: string; ok: boolean; lines: string[] }

const date = (value: string) =>
  new Date(value).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short", hourCycle: "h23", timeZone: "America/Argentina/Buenos_Aires" })

export function evidence(f: Facts, reason: Reason): Section[] {
  const money = (n: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: f.currency }).format(n)
  const matches = Math.abs(f.paid - f.total) < 0.01
  const { buyer } = f
  const sections: Record<SectionKey, Omit<Section, "key">> = {
    payment: {
      title: "Pago",
      ok: !!f.captured_at && matches,
      lines: [
        f.operation ? `Operación de Mercado Pago ${f.operation}` : "Sin número de operación de Mercado Pago",
        f.captured_at ? `Cobrado el ${date(f.captured_at)}: ${money(f.paid)}` : "El pago no figura cobrado",
        matches ? "Lo cobrado coincide con la venta" : `La venta es de ${money(f.total)}: revisá la diferencia`,
      ],
    },
    buyer: {
      title: "Comprador",
      ok: !!(buyer.name && buyer.dni && buyer.email),
      lines: [
        buyer.name,
        buyer.dni ? `DNI ${buyer.dni}` : "Sin DNI",
        buyer.email,
        buyer.phone ? `Teléfono ${buyer.phone}` : "",
        buyer.address,
      ].filter(Boolean),
    },
    terms: {
      title: "Aceptación de términos",
      ok: !!f.terms_at,
      lines: [f.terms_at ? `Aceptados al comprar el ${date(f.terms_at)}` : "No quedó registrada"],
    },
    shipment: {
      title: "Entrega",
      ok: !!f.delivered_at,
      lines: [
        f.method ?? "Sin preparar",
        ...f.tracking.map((n) => `Seguimiento ${n}`),
        f.shipped_at ? `Despachado el ${date(f.shipped_at)}` : "",
        f.delivered_at ? `Entregado el ${date(f.delivered_at)}` : "No figura entregado",
      ].filter(Boolean),
    },
    files: {
      title: "Comprobantes",
      ok: !!f.files.length && !f.missing_files.length,
      lines: [...f.files, ...f.missing_files.map((name) => `Falta: ${name}`), ...(f.files.length ? [] : ["No hay archivos cargados"])],
    },
    history: {
      title: "Compras anteriores sin reclamos",
      ok: !!f.history.length,
      lines: f.history.length ? f.history : ["No tiene otras compras entregadas"],
    },
    products: { title: "Productos vendidos", ok: !!f.products.length, lines: f.products },
  }
  return ORDER[reason].map((key) => ({ key, ...sections[key] }))
}

/** Días corridos hasta el vencimiento; negativo si ya pasó. */
export const daysLeft = (due: string | Date, now = new Date()) =>
  Math.floor((new Date(due).getTime() - now.getTime()) / 86_400_000)
