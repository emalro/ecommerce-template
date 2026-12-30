import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Container } from "@medusajs/ui"
import DeliveryProofs from "../components/order/delivery-proofs"
import ExternalInvoice from "../components/order/external-invoice"
import RecipientDocument from "../components/order/recipient-document"
import Review from "../components/order/review"
import Tracking from "../components/order/tracking"

// Lo propio de la tienda en un solo bloque, en el orden en que se despacha.
const OrderPanelWidget = (props: DetailWidgetProps<AdminOrder>) => (
  <Container className="divide-y p-0">
    <Review {...props} />
    <RecipientDocument {...props} />
    <Tracking {...props} />
    <DeliveryProofs {...props} />
    <ExternalInvoice {...props} />
  </Container>
)

export const config = defineWidgetConfig({ zone: "order.details.side.after" })

export default OrderPanelWidget
