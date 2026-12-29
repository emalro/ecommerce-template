import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const DAY = 24 * 60 * 60 * 1000

export type AbandonedCart = {
  id: string
  email: string
  currency: string
  total: number
  last_activity: string
  reminder_sent_at: string | null
  items: { variant_id: string; title: string; variant: string; quantity: number; total: number }[]
}

/**
 * Carritos con email y productos, quietos hace más de un día (y menos de 30), cuyo email
 * no compró después. Uno por email: el más reciente.
 */
export function selectAbandoned(carts: any[], orders: any[], now = Date.now()): AbandonedCart[] {
  const lastOrder = new Map<string, number>()
  for (const o of orders) {
    const email = String(o.email ?? "").toLowerCase()
    lastOrder.set(email, Math.max(lastOrder.get(email) ?? 0, new Date(o.created_at).getTime()))
  }

  const seen = new Set<string>()
  return carts
    .filter((c) => c.email && !c.completed_at && c.items?.length)
    .map((c) => ({
      cart: c,
      // cart.updated_at también cambia al anotar el recordatorio: manda la fecha de los productos.
      at: Math.max(...c.items.map((i: any) => new Date(i.updated_at).getTime())),
    }))
    .sort((a, b) => b.at - a.at)
    .filter(({ cart, at }) => {
      const email = cart.email.toLowerCase()
      if (seen.has(email)) return false
      seen.add(email)
      return at <= now - DAY && at >= now - 30 * DAY && !((lastOrder.get(email) ?? 0) >= at)
    })
    .map(({ cart, at }) => {
      // shortcut: precios con impuestos incluidos y sin cupones; usar los totales de Medusa si se agregan.
      const items = cart.items.map((i: any) => ({
        variant_id: i.variant_id,
        title: i.product_title ?? i.title,
        variant: i.variant_title ?? "",
        quantity: Number(i.quantity),
        total: Number(i.unit_price) * Number(i.quantity),
      }))
      return {
        id: cart.id,
        email: cart.email,
        currency: cart.currency_code,
        total: items.reduce((sum: number, i: { total: number }) => sum + i.total, 0),
        last_activity: new Date(at).toISOString(),
        reminder_sent_at: (cart.metadata?.reminder_sent_at as string) ?? null,
        items,
      }
    })
}

export async function listAbandonedCarts(container: MedusaContainer) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // shortcut: los 500 carritos con email y 500 pedidos más nuevos; paginar si la tienda los supera.
  const [{ data: carts }, { data: orders }] = await Promise.all([
    query.graph({
      entity: "cart",
      fields: ["id", "email", "currency_code", "completed_at", "metadata", "items.*"],
      filters: { completed_at: null, email: { $ne: null } } as never,
      pagination: { take: 500, order: { created_at: "DESC" } },
    }),
    query.graph({
      entity: "order",
      fields: ["email", "created_at"],
      pagination: { take: 500, order: { created_at: "DESC" } },
    }),
  ])
  return selectAbandoned(carts, orders)
}
