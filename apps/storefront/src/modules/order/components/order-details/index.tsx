import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
}

const STATUS_LABELS: Record<string, string> = {
  not_fulfilled: "Sin preparar",
  partially_fulfilled: "Preparado en parte",
  fulfilled: "Preparado",
  partially_shipped: "Enviado en parte",
  shipped: "Enviado",
  partially_delivered: "Entregado en parte",
  delivered: "Entregado",
  not_paid: "Sin pagar",
  awaiting: "Pendiente",
  authorized: "Pendiente de acreditación",
  partially_authorized: "Autorizado en parte",
  captured: "Pagado",
  partially_captured: "Pagado en parte",
  refunded: "Reintegrado",
  partially_refunded: "Reintegrado en parte",
  requires_action: "Requiere una acción",
  canceled: "Cancelado",
}

const OrderDetails = ({ order, showStatus }: OrderDetailsProps) => {
  const formatStatus = (status: string) => STATUS_LABELS[status] ?? status

  return (
    <div>
      <Text>
        Enviamos la confirmación del pedido a{" "}
        <span
          className="text-ui-fg-medium-plus font-semibold"
          data-testid="order-email"
        >
          {order.email}
        </span>
        .
      </Text>
      <Text className="mt-2">
        Fecha del pedido:{" "}
        <span data-testid="order-date">
          {new Date(order.created_at).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}
        </span>
      </Text>
      <Text className="mt-2 text-ui-fg-interactive">
        Número de pedido: <span data-testid="order-id">{order.display_id}</span>
      </Text>

      <div className="flex items-center text-compact-small gap-x-4 mt-4">
        {showStatus && (
          <>
            <Text>
              Estado del envío:{" "}
              <span className="text-ui-fg-subtle " data-testid="order-status">
                {formatStatus(order.fulfillment_status)}
              </span>
            </Text>
            <Text>
              Estado del pago:{" "}
              <span
                className="text-ui-fg-subtle "
                sata-testid="order-payment-status"
              >
                {formatStatus(order.payment_status)}
              </span>
            </Text>
          </>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
