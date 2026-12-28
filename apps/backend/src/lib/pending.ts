// Lo que el vendedor tiene que atender, a partir de pedidos y variantes.
export const LOW_STOCK = 3

export type PendingAction =
  | { type: "capture"; paymentId: string }
  | { type: "fulfill"; orderId: string; items: { id: string; quantity: number }[] }

export type PendingItem = {
  label: string
  href: string
  action?: PendingAction
  email?: string
  date?: string | Date
  total?: number
  currency?: string
  left?: number
}

const orderItem = (o: any): PendingItem => ({
  label: `Pedido #${o.display_id}`,
  href: `/orders/${o.id}`,
  email: o.email,
  date: o.created_at,
  total: o.total === undefined ? undefined : Number(o.total),
  currency: o.currency_code,
})

// Solo transferencias: un cobro de Mercado Pago lo confirma Mercado Pago.
const capture = (o: any): PendingAction | undefined => {
  const payment = (o.payment_collections ?? [])
    .flatMap((c: any) => c.payments ?? [])
    .find((p: any) => p.provider_id?.startsWith("pp_system_default") && !p.captured_at && !p.canceled_at)
  return payment && { type: "capture", paymentId: payment.id }
}

// Preparación completa; las parciales se hacen desde el pedido.
const fulfill = (o: any): PendingAction | undefined => {
  if (o.fulfillment_status !== "not_fulfilled" || !o.items?.length) return
  const items = o.items.map((i: any) => ({ id: i.id, quantity: Number(i.quantity) }))
  return { type: "fulfill", orderId: o.id, items }
}

export function pendingOrders(orders: any[]) {
  const open = orders.filter((o) => o.status !== "canceled")
  const paid = open.filter((o) => o.payment_status === "captured")
  return {
    toConfirm: open
      .filter((o) => o.payment_status === "authorized")
      .map((o) => ({ ...orderItem(o), action: capture(o) })),
    toPrepare: paid
      .filter((o) => ["not_fulfilled", "partially_fulfilled"].includes(o.fulfillment_status))
      .map((o) => ({ ...orderItem(o), action: fulfill(o) })),
    toShip: paid.filter((o) => o.fulfillment_status === "fulfilled").map(orderItem),
  }
}

export function lowStock(variants: any[]): PendingItem[] {
  const low = variants.flatMap((v) => {
    if (!v.manage_inventory || v.product?.status !== "published" || !v.inventory_items?.length) {
      return []
    }
    const available = Math.min(
      ...v.inventory_items.map((item: any) => {
        const units = (item.inventory?.location_levels ?? []).reduce(
          (sum: number, l: any) =>
            sum + Number(l.stocked_quantity ?? 0) - Number(l.reserved_quantity ?? 0),
          0
        )
        return Math.floor(units / (item.required_quantity || 1))
      })
    )
    if (available > LOW_STOCK) return []
    return [
      {
        label: `${v.product.title} (${v.title})`,
        left: Math.max(available, 0),
        href: `/products/${v.product.id}/variants/${v.id}`,
      },
    ]
  })
  // Lo agotado primero.
  return low.sort((a, b) => a.left - b.left)
}

export type SetupStep = { label: string; hint: string; href?: string }

/** Lo que falta para vender de verdad; los datos de ejemplo cuentan como faltantes. */
export function setupSteps(
  env: Record<string, string | undefined>,
  store: { email: string; transfer: { alias: string; cbu: string } }
): SetupStep[] {
  const { alias, cbu } = store.transfer
  const inEnv = "Se carga en el .env del backend."
  const steps: (SetupStep & { done: boolean })[] = [
    {
      label: "Email de contacto",
      hint: "Recibe los avisos y los comprobantes.",
      href: "/settings/tienda",
      done: !!store.email && !store.email.endsWith(".example"),
    },
    {
      label: "Datos para transferencias",
      hint: "Alias o CBU reales.",
      href: "/settings/tienda",
      done: !!(alias || cbu) && !alias.includes(".demo.") && !/^0+$/.test(cbu),
    },
    { label: "Mercado Pago", hint: inEnv, done: !!env.MERCADOPAGO_ACCESS_TOKEN },
    {
      label: "Correo Argentino",
      hint: inEnv,
      done: !!env.MICORREO_USER && !env.MICORREO_URL?.includes("localhost"),
    },
    { label: "Envío de emails", hint: inEnv, done: !!env.SMTP_URL },
  ]
  return steps.filter((s) => !s.done).map(({ done, ...step }) => step)
}
