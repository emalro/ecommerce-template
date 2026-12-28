import { orderStatus } from "@modules/order/order-status"
import { HttpTypes } from "@medusajs/types"

const StatusBadge = ({ order }: { order: HttpTypes.StoreOrder }) => {
  const { label, color } = orderStatus(order)
  return (
    <span className={`rounded-circle px-3 py-1 txt-small-plus ${color}`} data-testid="order-status">
      {label}
    </span>
  )
}

export default StatusBadge
