import { isManual } from "@lib/constants"
import { retrieveRegion } from "@lib/data/regions"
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

  const region = await retrieveRegion(order.region_id!)
  const rows = [
    ["Alias", region?.metadata?.transfer_alias],
    ["CBU/CVU", region?.metadata?.transfer_cbu],
    ["Titular", region?.metadata?.transfer_holder],
  ].filter(([, value]) => value)

  return (
    <Container className="flex flex-col gap-y-2" data-testid="transfer-data">
      <Heading level="h2" className="text-xl-semi">
        Transferí {convertToLocale({ amount: payment.amount, currency_code: order.currency_code })}
      </Heading>
      {rows.length ? (
        rows.map(([label, value]) => (
          <Text key={String(label)}>
            {String(label)}: <strong>{String(value)}</strong>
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
