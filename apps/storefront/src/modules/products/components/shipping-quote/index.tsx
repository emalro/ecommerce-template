"use client"

import { quoteShipping, ShippingQuote } from "@lib/data/shipping-quote"
import { convertToLocale } from "@lib/util/money"
import { Button } from "@modules/common/components/ui"
import { FormEvent, useState } from "react"

const money = (amount: number) => convertToLocale({ amount, currency_code: "ars" })

const ShippingQuoteForm = ({ variantId, free }: { variantId?: string; free: boolean }) => {
  const [postalCode, setPostalCode] = useState("")
  const [result, setResult] = useState<ShippingQuote>()
  const [loading, setLoading] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!variantId) return
    setLoading(true)
    setResult(await quoteShipping(postalCode, variantId))
    setLoading(false)
  }

  const line = (label: string, amount: number) => (
    <li className="flex justify-between gap-4">
      <span>{label}</span>
      <span>{free ? "Gratis" : money(amount)}</span>
    </li>
  )

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 txt-small">
      <label htmlFor="quote-postal-code">Calculá tu envío</label>
      <div className="flex gap-2">
        <input
          id="quote-postal-code"
          value={postalCode}
          onChange={(e) => setPostalCode(e.target.value)}
          placeholder="Código postal"
          autoComplete="postal-code"
          required
          className="h-10 min-w-0 flex-1 rounded-base border border-ui-border-base bg-photo px-3"
        />
        <Button type="submit" variant="secondary" isLoading={loading}>
          Calcular
        </Button>
      </div>
      <div aria-live="polite">
        {result?.error && <p className="text-ui-fg-error">{result.error}</p>}
        {result && !result.error && (
          <ul className="flex flex-col gap-1">
            {result.home != null && line(result.estimated ? "A domicilio (estimado)" : "A domicilio", result.home)}
            {result.branch != null && line("A sucursal de Correo", result.branch)}
            {result.home == null && <li>El costo se calcula al finalizar la compra.</li>}
          </ul>
        )}
      </div>
    </form>
  )
}

export default ShippingQuoteForm
