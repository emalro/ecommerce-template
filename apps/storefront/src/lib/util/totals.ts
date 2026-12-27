type Totals = {
  total?: number | null
  tax_total?: number | null
  shipping_total?: number | null
  original_shipping_total?: number | null
  items?:
    | {
        quantity: number
        unit_price: number
        compare_at_unit_price?: number | null
        original_total?: number | null
      }[]
    | null
}

/**
 * Desglose con impuestos que siempre cierra: productos (a precio de lista)
 * - ofertas + envío - cupones = total = subtotal sin impuestos + impuestos.
 */
export const breakdown = (totals: Totals) => {
  const total = totals.total ?? 0
  const tax = totals.tax_total ?? 0
  const items = totals.items ?? []
  const current = items.reduce(
    (sum, i) => sum + (i.original_total ?? i.unit_price * i.quantity),
    0
  )
  const offers = items.reduce(
    (sum, i) => sum + Math.max((i.compare_at_unit_price ?? i.unit_price) - i.unit_price, 0) * i.quantity,
    0
  )
  const shipping = totals.shipping_total ?? 0
  const originalShipping = Math.max(totals.original_shipping_total ?? 0, shipping)
  const rest = current + shipping - total
  const coupons = rest > 0.005 ? rest : 0

  return {
    products: current + offers,
    offers,
    coupons,
    shipping,
    originalShipping,
    subtotal: total - tax,
    tax,
    total,
    savings: offers + coupons + originalShipping - shipping,
  }
}
