// Señales para revisar un pedido antes de despacharlo. Ninguna prueba fraude: solo pide mirar el caso.
export type RiskRules = {
  chargeback: boolean
  identity: boolean
  frequency: boolean
  first_purchase: boolean
  card_holder: boolean
  max_orders: number
  window_minutes: number
  amount_times: number
}

export const DEFAULT_RULES: RiskRules = {
  chargeback: true,
  identity: true,
  frequency: true,
  first_purchase: true,
  card_holder: true,
  max_orders: 3,
  window_minutes: 10,
  amount_times: 4,
}

export type RiskOrder = {
  id: string
  display_id: number
  email?: string | null
  status?: string
  created_at: string | Date
  total?: unknown
  card_holder?: string | null
  shipping_address?: {
    first_name?: string | null
    last_name?: string | null
    address_1?: string | null
    postal_code?: string | null
    metadata?: Record<string, unknown> | null
  } | null
}

export type Reason = { title: string; detail: string }

// Con menos ventas previas el promedio no dice nada.
const MIN_HISTORY = 5

const plain = (value: unknown) =>
  String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim()

const identify = (o: RiskOrder) => {
  const a = o.shipping_address
  const street = plain(a?.address_1)
  const postal = String(a?.postal_code ?? "").replace(/\D/g, "")
  return {
    order: o,
    at: new Date(o.created_at).getTime(),
    dni: String(a?.metadata?.dni ?? "").replace(/\D/g, ""),
    email: plain(o.email),
    name: plain(`${a?.first_name ?? ""} ${a?.last_name ?? ""}`),
    // Con piso y departamento: los vecinos de un edificio no son la misma dirección.
    address: street && postal ? [street, postal, plain(a?.metadata?.floor), plain(a?.metadata?.apartment)].join("|") : "",
  }
}

// "Ana Pérez" y "Ana María Pérez" son la misma persona.
const sameName = (a: string, b: string) => {
  const [short, long] = [a.split(" "), b.split(" ")].sort((x, y) => x.length - y.length)
  // La tarjeta puede traer una inicial: "ANA M PEREZ".
  return short.every((word) => long.some((w) => w === word || ((w.length === 1 || word.length === 1) && w[0] === word[0])))
}

export function riskReasons(orders: RiskOrder[], disputed: Set<string>, rules: RiskRules) {
  const all = orders.map(identify)
  return (orderId: string): Reason[] => {
    const me = all.find((x) => x.order.id === orderId)
    if (!me) return []
    const others = all.filter((x) => x !== me)
    const samePerson = (x: (typeof all)[number]) => (!!me.dni && x.dni === me.dni) || (!!me.email && x.email === me.email)
    const reasons: Reason[] = []

    if (rules.chargeback) {
      const past = [me, ...others].find(
        (x) => disputed.has(x.order.id) && (x === me || samePerson(x) || (!!me.address && x.address === me.address))
      )
      if (past) {
        const by = past === me ? "" : me.dni && past.dni === me.dni ? "el mismo DNI" : me.email && past.email === me.email ? "el mismo email" : "la misma dirección"
        reasons.push({
          title: past === me ? "Pago desconocido" : `Contracargo anterior con ${by}`,
          detail: `Pedido #${past.order.display_id}.`,
        })
      }
    }

    const holder = me.order.card_holder
    if (rules.card_holder && holder && me.name && !sameName(plain(holder), me.name)) {
      reasons.push({ title: "Titular de la tarjeta distinto del comprador", detail: `La tarjeta está a nombre de ${holder}.` })
    }

    if (rules.identity && me.dni) {
      const sameDni = others.filter((x) => x.dni === me.dni && x.at <= me.at)
      const other = sameDni.find((x) => x.name && me.name && !sameName(x.name, me.name))
      if (other) reasons.push({ title: "El mismo DNI con otro nombre", detail: `Pedido #${other.order.display_id}.` })
      const emails = new Set([me, ...sameDni].map((x) => x.email).filter(Boolean))
      if (emails.size >= 3) reasons.push({ title: "El mismo DNI con varios emails", detail: `${emails.size} emails distintos.` })
    }

    if (rules.frequency) {
      const from = me.at - rules.window_minutes * 60_000
      const count = 1 + others.filter((x) => samePerson(x) && x.at >= from && x.at <= me.at).length
      if (count >= rules.max_orders) {
        reasons.push({ title: "Varios pedidos en poco tiempo", detail: `${count} pedidos en ${rules.window_minutes} minutos.` })
      }
    }

    if (rules.first_purchase) {
      const before = others.filter((x) => x.at < me.at && x.order.status !== "canceled")
      if (before.length >= MIN_HISTORY && !before.some(samePerson)) {
        const average = before.reduce((sum, x) => sum + Number(x.order.total ?? 0), 0) / before.length
        const times = average > 0 ? Number(me.order.total ?? 0) / average : 0
        if (times > rules.amount_times) {
          reasons.push({
            title: "Primera compra con monto alto",
            detail: `${times.toFixed(1).replace(".", ",")} veces el promedio de la tienda.`,
          })
        }
      }
    }

    return reasons
  }
}
