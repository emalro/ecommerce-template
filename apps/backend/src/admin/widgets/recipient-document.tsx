import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, Text } from "@medusajs/ui"

// El panel no muestra la metadata de la dirección, y los correos piden el DNI al despachar.
const RecipientDocumentWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const dni = data.shipping_address?.metadata?.dni
  if (!dni) {
    return null
  }

  return (
    <Container className="flex justify-between px-6 py-4">
      <Heading level="h2">DNI del destinatario</Heading>
      <Text>{String(dni)}</Text>
    </Container>
  )
}

export const config = defineWidgetConfig({ zone: "order.details.side.after" })

export default RecipientDocumentWidget
