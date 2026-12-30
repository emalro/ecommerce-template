"use client"

import { Button, Heading, Text, clx } from "@modules/common/components/ui"

import PaymentButton from "../payment-button"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useSearchParams } from "next/navigation"
import { useState, useTransition } from "react"
import { setTermsAccepted } from "@lib/data/cart"
import { checkoutRules } from "@lib/util/checkout-rules"
import { HttpTypes } from "@medusajs/types"

const link = (href: string, text: string) => (
  <LocalizedClientLink href={href} target="_blank" className="underline">
    {text}
  </LocalizedClientLink>
)

const policies = (
  <>
    los {link("/terms", "términos y condiciones")}, la {link("/returns", "política de devoluciones")} y la{" "}
    {link("/privacy", "política de privacidad")}
  </>
)

const Review = ({ cart }: { cart: HttpTypes.StoreCart }) => {
  const searchParams = useSearchParams()

  const isOpen = searchParams.get("step") === "review"

  const termsRequired = checkoutRules(cart).terms
  const accepted = !!cart.metadata?.terms_accepted_at
  const [saving, startSaving] = useTransition()
  const [failed, setFailed] = useState(false)

  const paidByGiftcard = !!(
    (cart as unknown as Record<string, unknown>)?.gift_cards && ((cart as unknown as Record<string, unknown>)?.gift_cards as unknown[])?.length > 0 && cart?.total === 0
  )

  const previousStepsCompleted =
    cart.shipping_address &&
    (cart.shipping_methods?.length ?? 0) > 0 &&
    (cart.payment_collection || paidByGiftcard)

  return (
    <div className="bg-white">
      <div className="flex flex-row items-center justify-between mb-6">
        <Heading
          level="h2"
          className={clx(
            "flex flex-row text-3xl-regular gap-x-2 items-baseline",
            {
              "opacity-50 pointer-events-none select-none": !isOpen,
            }
          )}
        >
          Revisión
        </Heading>
      </div>
      {isOpen && previousStepsCompleted && (
        <>
          {termsRequired ? (
            <div className="mb-6">
              <label className="flex items-start gap-x-3 txt-medium-plus text-ui-fg-base">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4"
                  checked={accepted}
                  disabled={saving}
                  onChange={(e) => {
                    const checked = e.target.checked
                    setFailed(false)
                    startSaving(() => setTermsAccepted(checked).catch(() => setFailed(true)))
                  }}
                  data-testid="terms-checkbox"
                />
                <span>Leí y acepto {policies}.</span>
              </label>
              {failed && (
                <p role="alert" className="txt-medium text-ui-fg-error mt-2">
                  No se pudo guardar. Probá de nuevo.
                </p>
              )}
            </div>
          ) : (
            <Text className="txt-medium-plus text-ui-fg-base mb-6">
              Al confirmar el pedido aceptás {policies}.
            </Text>
          )}
          {termsRequired && !accepted ? (
            <Button size="large" disabled data-testid="submit-order-button">
              Aceptá los términos para continuar
            </Button>
          ) : (
            <PaymentButton cart={cart} data-testid="submit-order-button" />
          )}
        </>
      )}
    </div>
  )
}

export default Review
