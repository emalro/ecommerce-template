import { isManual } from "@lib/constants"
import { getStoreConfig } from "@lib/data/store"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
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

  const { transferAlias, transferCbu, transferHolder } = await getStoreConfig()
  const rows = [
    ["Alias", transferAlias],
    ["CBU/CVU", transferCbu],
    ["Titular", transferHolder],
  ].filter(([, value]) => value)

  return (
    <Container className="flex flex-col gap-y-2" data-testid="transfer-data">
      <Heading level="h2" className="text-xl-semi">
        Transferí {convertToLocale({ amount: payment.amount, currency_code: order.currency_code })}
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
    </Container>
  )
}

export default TransferInstructions
