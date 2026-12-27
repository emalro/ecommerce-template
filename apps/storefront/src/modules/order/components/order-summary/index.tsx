import { HttpTypes } from "@medusajs/types"
import CartTotals from "@modules/common/components/cart-totals"

const OrderSummary = ({ order }: { order: HttpTypes.StoreOrder }) => (
  <div>
    <h2 className="mb-3 text-base-semi">Resumen del pedido</h2>
    <CartTotals totals={order} />
  </div>
)

export default OrderSummary
