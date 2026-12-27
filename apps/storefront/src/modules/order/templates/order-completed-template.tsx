import { CheckCircleSolid } from "@medusajs/icons"
import { Heading } from "@modules/common/components/ui"
import { cookies as nextCookies } from "next/headers"

import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import PaymentDetails from "@modules/order/components/payment-details"
import TransferInstructions from "@modules/order/components/transfer-instructions"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  const cookies = await nextCookies()

  const isOnboarding = cookies.get("_medusa_onboarding")?.value === "true"

  const card = "rounded-large border border-ui-border-base bg-card p-5"

  return (
    <div className="py-6 small:py-10 min-h-[calc(100vh-64px)]">
      <div className="content-container max-w-5xl flex flex-col gap-4">
        {isOnboarding && <OnboardingCta orderId={order.id} />}
        <div
          className="grid grid-cols-1 items-start gap-4 small:grid-cols-[minmax(0,1fr)_340px]"
          data-testid="order-complete-container"
        >
          <div className="flex flex-col gap-4 min-w-0">
            <div className={`${card} flex gap-4`}>
              <CheckCircleSolid className="shrink-0 mt-1 text-[#0a6b39] w-8 h-8" />
              <div>
                <Heading level="h1" className="text-ui-fg-base text-2xl mb-2">
                  ¡Gracias! Tu pedido se realizó con éxito.
                </Heading>
                <OrderDetails order={order} />
              </div>
            </div>
            <TransferInstructions order={order} />
            <div className={card}>
              <Heading level="h2" className="text-xl mb-2">
                Productos
              </Heading>
              <Items order={order} />
            </div>
            <div className={card}>
              <ShippingDetails order={order} />
            </div>
            <div className={card}>
              <PaymentDetails order={order} />
            </div>
          </div>
          <div className={`${card} flex flex-col gap-4 small:sticky small:top-24`}>
            <Heading level="h2" className="text-xl">
              Resumen
            </Heading>
            <CartTotals totals={order} />
            <Help />
          </div>
        </div>
      </div>
    </div>
  )
}
