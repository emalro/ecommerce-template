// Lo que el vendedor tiene que atender, a partir de pedidos y variantes.
export const LOW_STOCK = 3

export type PendingItem = { label: string; href: string }

const orderItem = (o: any): PendingItem => ({
  label: `Pedido #${o.display_id} · ${o.email ?? ""}`,
  href: `/orders/${o.id}`,
})

export function pendingOrders(orders: any[]) {
  const open = orders.filter((o) => o.status !== "canceled")
  const paid = open.filter((o) => o.payment_status === "captured")
  return {
    toConfirm: open.filter((o) => o.payment_status === "authorized").map(orderItem),
    toPrepare: paid
      .filter((o) => ["not_fulfilled", "partially_fulfilled"].includes(o.fulfillment_status))
      .map(orderItem),
    toShip: paid.filter((o) => o.fulfillment_status === "fulfilled").map(orderItem),
  }
}

export function lowStock(variants: any[]): PendingItem[] {
  return variants.flatMap((v) => {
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
        label: `${v.product.title} (${v.title}): quedan ${Math.max(available, 0)}`,
        href: `/products/${v.product.id}/variants/${v.id}`,
      },
    ]
  })
}
