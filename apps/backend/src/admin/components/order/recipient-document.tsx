import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Heading, Text } from "@medusajs/ui"

// El panel no muestra la metadata de la dirección, y los correos piden el DNI al despachar.
const RecipientDocumentWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const dni = data.shipping_address?.metadata?.dni
  if (!dni) {
    return null
  }

  return (
    <div className="flex justify-between px-6 py-4">
      <Heading level="h2">DNI del destinatario</Heading>
      <Text>{String(dni)}</Text>
    </div>
  )
}

export default RecipientDocumentWidget
