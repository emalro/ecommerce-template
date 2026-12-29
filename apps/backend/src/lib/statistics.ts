// Ventas de un período a partir de los pedidos. Sin imports del servidor: el panel usa toCsv.
export const PERIODS = [1, 7, 30, 90]

type Row = {
  number: number
  date: string
  email: string
  payment: string
  shipping: string
  collected: number
}

// Los días se cortan con la hora de Argentina, no la del servidor.
const day = (date: string | Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date(date))

// Cobrado menos devuelto.
const collected = (o: any) =>
  (o.payment_collections ?? []).reduce(
    (sum: number, c: any) => sum + Number(c.captured_amount ?? 0) - Number(c.refunded_amount ?? 0),
    0
  )

const paymentName = (o: any) => {
  const payments = (o.payment_collections ?? []).flatMap((c: any) => c.payments ?? [])
  const id: string = (payments.find((p: any) => p.captured_at) ?? payments[0])?.provider_id ?? ""
  if (id.startsWith("pp_system_default")) return "Transferencia"
  if (id.startsWith("pp_mercadopago")) return "Mercado Pago"
  if (id.startsWith("pp_stripe")) return "Stripe"
  return "Otro"
}

const sum = (rows: Row[]) => rows.reduce((total, r) => total + r.collected, 0)

const group = (rows: Row[], key: "payment" | "shipping", value: (r: Row) => number) => {
  const totals = new Map<string, number>()
  for (const r of rows) totals.set(r[key], (totals.get(r[key]) ?? 0) + value(r))
  return [...totals].map(([name, total]) => ({ name, total })).sort((a, b) => b.total - a.total)
}

export function statistics(orders: any[], days: number, now = new Date()) {
  const open = orders.filter((o) => o.status !== "canceled")
  const sales = open.filter((o) => collected(o) > 0)
  const dates = Array.from({ length: days * 2 }, (_, i) =>
    day(new Date(now.getTime() - (days * 2 - 1 - i) * 86_400_000))
  )
  const current = dates.slice(days)
  const rowsIn = (range: string[]) =>
    sales
      .filter((o) => range.includes(day(o.created_at)))
      .map((o): Row => ({
        number: o.display_id,
        date: day(o.created_at),
        email: String(o.email ?? "").toLowerCase(),
        payment: paymentName(o),
        shipping: o.shipping_methods?.[0]?.name ?? "Sin envío",
        collected: collected(o),
      }))

  // Repite quien compró en el período y ya tiene más de una compra hasta el final de ese período.
  const summary = (range: string[]) => {
    const rows = rowsIn(range)
    const buyers = [...new Set(rows.map((r) => r.email))]
    const repeat = buyers.filter(
      (email) =>
        sales.filter(
          (o) =>
            String(o.email ?? "").toLowerCase() === email && day(o.created_at) <= range[range.length - 1]
        ).length > 1
    ).length
    return {
      total: sum(rows),
      orders: rows.length,
      average: rows.length ? sum(rows) / rows.length : 0,
      repeat: buyers.length ? Math.round((repeat / buyers.length) * 100) : 0,
    }
  }

  const rows = rowsIn(current)
  const numbers = new Set(rows.map((r) => r.number))
  const products = new Map<string, { id: string; title: string; units: number; total: number }>()
  for (const item of sales.filter((o) => numbers.has(o.display_id)).flatMap((o) => o.items ?? [])) {
    const id = item.product_id ?? item.title
    const p = products.get(id) ?? { id, title: item.product_title ?? item.title, units: 0, total: 0 }
    p.units += Number(item.quantity)
    p.total += Number(item.total ?? 0)
    products.set(id, p)
  }
  const unpaid = open.filter((o) => o.payment_status === "authorized")

  return {
    ...summary(current),
    previous: summary(dates.slice(0, days)),
    unpaid: {
      orders: unpaid.length,
      total: unpaid.reduce((total, o) => total + Number(o.total ?? 0), 0),
    },
    byDay: current.map((date) => {
      const ofDay = rows.filter((r) => r.date === date)
      return { date, orders: ofDay.length, total: sum(ofDay) }
    }),
    payments: group(rows, "payment", (r) => r.collected),
    shipping: group(rows, "shipping", () => 1),
    products: [...products.values()].sort((a, b) => b.total - a.total).slice(0, 5),
    rows,
  }
}

// Punto y coma, coma decimal y BOM: así lo abre Excel en español. El apóstrofo evita
// que un email que empieza con = + - @ se ejecute como fórmula.
export function toCsv(rows: Row[]) {
  const cell = (value: string | number) => {
    const text =
      typeof value === "number"
        ? String(value).replace(".", ",")
        : value.replace(/^[=+\-@\t\r]/, "'$&")
    return `"${text.replace(/"/g, '""')}"`
  }
  const lines = rows.map((r) =>
    [r.number, r.date, r.email, r.payment, r.shipping, r.collected].map(cell).join(";")
  )
  return "\ufeff" + ["Pedido;Fecha;Email;Pago;Envío;Cobrado", ...lines].join("\r\n")
}
