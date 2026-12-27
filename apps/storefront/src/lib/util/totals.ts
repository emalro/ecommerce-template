type Totals = {
  total?: number | null
  tax_total?: number | null
  item_subtotal?: number | null
  shipping_total?: number | null
  shipping_tax_total?: number | null
  discount_total?: number | null
  items?: { quantity: number; unit_price: number; compare_at_unit_price?: number | null }[] | null
}

/**
 * Desglose que siempre cierra: productos + envío - descuento = subtotal sin
 * impuestos, y subtotal + impuestos = total.
 */
export const breakdown = (totals: Totals) => {
  const total = totals.total ?? 0
  const tax = totals.tax_total ?? 0
  const products = totals.item_subtotal ?? 0
  // Envío ya con sus descuentos, sin impuestos.
  const shipping = (totals.shipping_total ?? 0) - (totals.shipping_tax_total ?? 0)
  const subtotal = total - tax
  const discount = products + shipping - subtotal
  const offers = (totals.items ?? []).reduce(
    (sum, i) => sum + Math.max((i.compare_at_unit_price ?? i.unit_price) - i.unit_price, 0) * i.quantity,
    0
  )

  return {
    products,
    shipping,
    discount: discount > 0.005 ? discount : 0,
    subtotal,
    tax,
    total,
    savings: offers + (totals.discount_total ?? 0),
  }
}
