import { Container, Heading, Text } from "@modules/common/components/ui"

import { getPaymentInfo, isCash, isManual, isStripeLike } from "@lib/constants"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"

type PaymentDetailsProps = {
  order: HttpTypes.StoreOrder
}

const PaymentDetails = ({ order }: PaymentDetailsProps) => {
  const payment = order.payment_collections?.[0].payments?.[0]

  return (
    <div>
      <Heading level="h2" className="text-xl mb-4">
        Pago
      </Heading>
      <div>
        {payment && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 w-full">
            <div className="flex flex-col">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                Medio de pago
              </Text>
              <Text
                className="txt-medium text-ui-fg-subtle"
                data-testid="payment-method"
              >
                {getPaymentInfo(payment.provider_id)?.title || payment.provider_id}
              </Text>
            </div>
            <div className="flex flex-col sm:col-span-2">
              <Text className="txt-medium-plus text-ui-fg-base mb-1">
                Detalle del pago
              </Text>
              <div className="flex gap-2 txt-medium text-ui-fg-subtle items-center">
                <Container className="flex items-center h-7 w-fit p-2 bg-ui-button-neutral-hover">
                  {getPaymentInfo(payment.provider_id)?.icon}
                </Container>
                <Text data-testid="payment-amount">
                  {isStripeLike(payment.provider_id) && payment.data?.card_last4
                    ? `**** **** **** ${payment.data.card_last4}`
                    : isCash(payment.provider_id) && !payment.captured_at
                    ? `${convertToLocale({
                        amount: payment.amount,
                        currency_code: order.currency_code,
                      })} a pagar en efectivo al retirar`
                    : isManual(payment.provider_id) && !payment.captured_at
                    ? `${convertToLocale({
                        amount: payment.amount,
                        currency_code: order.currency_code,
                      })} pendiente de transferencia`
                    : `${convertToLocale({
                        amount: payment.amount,
                        currency_code: order.currency_code,
                      })} pagado el ${new Date(
                        payment.created_at ?? ""
                      ).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}`}
                </Text>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default PaymentDetails
