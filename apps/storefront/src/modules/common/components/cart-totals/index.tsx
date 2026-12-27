"use client"

import { convertToLocale } from "@lib/util/money"
import { breakdown } from "@lib/util/totals"
import { HttpTypes } from "@medusajs/types"
import React from "react"

type CartTotalsProps = {
  totals: HttpTypes.StoreCart | HttpTypes.StoreOrder
}

const green = "text-[#0a6b39] dark:text-[#63d29a]"

const CartTotals: React.FC<CartTotalsProps> = ({ totals }) => {
  const { products, shipping, discount, subtotal, tax, total, savings } =
    breakdown(totals)
  const format = (amount: number) =>
    convertToLocale({ amount, currency_code: totals.currency_code })
  const count = totals.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0

  const row = (label: string, value: string, testId: string, raw: number, className = "") => (
    <div className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <span className={className} data-testid={testId} data-value={raw}>
        {value}
      </span>
    </div>
  )

  // Sin costo de envío ni descuentos, "Productos" repetiría el subtotal.
  const detailed = shipping > 0 || discount > 0
  const units = `${count} ${count === 1 ? "producto" : "productos"}`

  return (
    <div className="flex flex-col gap-y-2 txt-medium text-ui-fg-subtle">
      {detailed &&
        row(`Productos (${count}), sin IVA`, format(products), "cart-products", products)}
      {!totals.shipping_methods?.length
        ? row("Envío", "Se calcula con tu dirección", "cart-shipping", 0)
        : shipping > 0
          ? row("Envío, sin IVA", format(shipping), "cart-shipping", shipping)
          : row("Envío", "Gratis", "cart-shipping", 0, green)}
      {discount > 0 &&
        row("Descuento", `- ${format(discount)}`, "cart-discount", discount, green)}
      <div className="mt-1 flex flex-col gap-y-2 border-t border-ui-border-base pt-3">
        {row(detailed ? "Subtotal sin impuestos" : `Subtotal sin impuestos (${units})`, format(subtotal), "cart-subtotal", subtotal)}
        {row("IVA", `+ ${format(tax)}`, "cart-taxes", tax)}
      </div>
      <div className="mt-1 flex items-center justify-between border-t border-ui-border-base pt-3 text-ui-fg-base">
        <span className="txt-large-plus">Total</span>
        <span className="text-2xl" data-testid="cart-total" data-value={total}>
          {format(total)}
        </span>
      </div>
      {savings > 0 && (
        <span className={`text-right txt-small-plus ${green}`}>Ahorrás {format(savings)}</span>
      )}
    </div>
  )
}

export default CartTotals
