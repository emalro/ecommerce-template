"use server"

import { sdk } from "@lib/config"

export type ShippingQuote = {
  home?: number | null
  branch?: number | null
  estimated?: boolean
  error?: string
}

export const quoteShipping = async (postalCode: string, variantId: string) =>
  sdk.client
    .fetch<ShippingQuote>("/store/shipping-quote", {
      method: "POST",
      body: { postal_code: postalCode.trim(), variant_id: variantId },
      cache: "no-store",
    })
    .catch(
      (err): ShippingQuote => ({
        error:
          err.status === 400
            ? "Escribí un código postal válido, por ejemplo 2000."
            : "No pudimos calcular el envío. Probá de nuevo.",
      })
    )
