"use client"

import { convertToLocale } from "@lib/util/money"
import { breakdown } from "@lib/util/totals"
import { HttpTypes } from "@medusajs/types"
import React, { ReactNode } from "react"

type CartTotalsProps = {
  totals: HttpTypes.StoreCart | HttpTypes.StoreOrder
}

const green = "text-[#0a6b39] dark:text-[#63d29a]"

const CartTotals: React.FC<CartTotalsProps> = ({ totals }) => {
  const {
    products,
    offers,
    coupons,
    shipping,
    originalShipping,
    subtotal,
    tax,
    total,
    savings,
  } = breakdown(totals)
  const format = (amount: number) =>
    convertToLocale({ amount, currency_code: totals.currency_code })
  const count = totals.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0

  const row = (label: string, value: ReactNode, testId: string, raw: number, className = "") => (
    <div className="flex items-center justify-between gap-4">
      <span>{label}</span>
      <span className={className} data-testid={testId} data-value={raw}>
        {value}
      </span>
    </div>
  )

  const shippingValue = !totals.shipping_methods?.length ? (
    "Se calcula con tu dirección"
  ) : (
    <>
      {originalShipping > shipping && (
        <s className="mr-2 text-ui-fg-muted">{format(originalShipping)}</s>
      )}
      {shipping > 0 ? format(shipping) : <span className={green}>Gratis</span>}
    </>
  )

  return (
    <div className="flex flex-col gap-y-2 txt-medium text-ui-fg-subtle">
      {row(`Productos (${count})`, format(products), "cart-products", products)}
      {offers > 0 &&
        row("Descuento por ofertas", `- ${format(offers)}`, "cart-offers", offers, green)}
      {coupons > 0 &&
        row("Cupones", `- ${format(coupons)}`, "cart-discount", coupons, green)}
      {row("Envío", shippingValue, "cart-shipping", shipping)}
      <div className="mt-1 flex items-center justify-between border-t border-ui-border-base pt-3 text-ui-fg-base">
        <span className="txt-large-plus">Total</span>
        <span className="text-2xl" data-testid="cart-total" data-value={total}>
          {format(total)}
        </span>
      </div>
      {savings > 0 && (
        <span className={`text-right txt-small-plus ${green}`}>Ahorrás {format(savings)}</span>
      )}
      <div className="mt-1 flex flex-col gap-y-1 border-t border-ui-border-base pt-3 txt-small">
        {row("Subtotal sin impuestos", format(subtotal), "cart-subtotal", subtotal)}
        {row("IVA", `+ ${format(tax)}`, "cart-taxes", tax)}
        {row("Total con impuestos", format(total), "cart-total-with-tax", total)}
      </div>
    </div>
  )
}

export default CartTotals
