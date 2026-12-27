import { isManual } from "@lib/constants"
import { getStoreConfig } from "@lib/data/store"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Container, Heading, Text } from "@modules/common/components/ui"

const TransferInstructions = async ({
  order,
}: {
  order: HttpTypes.StoreOrder
}) => {
  const payment = order.payment_collections?.[0]?.payments?.[0]

  if (!payment || !isManual(payment.provider_id) || payment.captured_at) {
    return null
  }

  const { transferAlias, transferCbu, transferHolder, email, whatsapp } =
    await getStoreConfig()
  const amount = convertToLocale({ amount: payment.amount, currency_code: order.currency_code })
  const subject = `Comprobante del pedido #${order.display_id}`
  const message = `Hola, te mando el comprobante de la transferencia del pedido #${order.display_id} por ${amount}.`
  const button =
    "rounded-rounded border border-ui-border-base px-4 py-2 txt-medium-plus hover:bg-ui-bg-subtle"
  const rows = [
    ["Alias", transferAlias],
    ["CBU/CVU", transferCbu],
    ["Titular", transferHolder],
  ].filter(([, value]) => value)

  return (
    <Container className="flex flex-col gap-y-2 rounded-large border border-ui-border-base bg-card p-5" data-testid="transfer-data">
      <Heading level="h2" className="text-xl-semi">
        Transferí {amount}
      </Heading>
      {rows.length ? (
        rows.map(([label, value]) => (
          <Text key={label}>
            {label}: <strong>{value}</strong>
          </Text>
        ))
      ) : (
        <Text>La tienda te va a enviar los datos para transferir.</Text>
      )}
      <Text className="text-ui-fg-subtle">
        Indicá el pedido #{order.display_id} en la referencia. Lo preparamos cuando
        se acredite el pago.
      </Text>
      <div className="mt-3 border-t border-ui-border-base pt-4">
        <Text className="txt-medium-plus">Después mandanos el comprobante</Text>
        <div className="mt-2 flex flex-wrap gap-2">
          {whatsapp && (
            <a
              className={button}
              href={`https://wa.me/${whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
            >
              Enviar por WhatsApp
            </a>
          )}
          {email && (
            <a
              className={button}
              href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
            >
              Enviar por email
            </a>
          )}
          {!whatsapp && !email && (
            <LocalizedClientLink className={button} href="/contact">
              Contactar a la tienda
            </LocalizedClientLink>
          )}
        </div>
      </div>
    </Container>
  )
}

export default TransferInstructions
