import { Button } from "@modules/common/components/ui"

import Thumbnail from "@modules/products/components/thumbnail"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import StatusBadge from "@modules/order/components/status-badge"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"

const SHOWN = 5

const OrderCard = ({ order }: { order: HttpTypes.StoreOrder }) => {
  const items = order.items ?? []
  const units = items.reduce((total, item) => total + item.quantity, 0)

  return (
    <div
      className="flex flex-col gap-4 rounded-large border border-ui-border-base bg-card p-4"
      data-testid="order-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-large-semi">
            Pedido #<span data-testid="order-display-id">{order.display_id}</span>
          </span>
          <p className="txt-small text-ui-fg-subtle">
            <span data-testid="order-created-at">
              {new Date(order.created_at).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}
            </span>
            {", "}
            {units} {units === 1 ? "producto" : "productos"}
          </p>
        </div>
        <StatusBadge order={order} />
      </div>
      <ul className="flex flex-wrap items-center gap-2">
        {items.slice(0, SHOWN).map((item) => (
          <li
            key={item.id}
            className="relative w-16"
            title={`${item.quantity} x ${item.title}`}
            data-testid="order-item"
          >
            <Thumbnail thumbnail={item.thumbnail} images={[]} size="square" />
            <span className="sr-only">
              {item.quantity} x {item.title}
            </span>
            {item.quantity > 1 && (
              <span aria-hidden className="absolute bottom-0 right-0 rounded-soft bg-[#111827] px-1 txt-small text-[#ffffff]">
                x{item.quantity}
              </span>
            )}
          </li>
        ))}
        {items.length > SHOWN && (
          <li className="txt-small text-ui-fg-subtle">+{items.length - SHOWN} más</li>
        )}
      </ul>
      <div className="flex items-center justify-between gap-2 border-t border-ui-border-base pt-3">
        <span className="text-large-semi" data-testid="order-amount">
          {convertToLocale({ amount: order.total, currency_code: order.currency_code })}
        </span>
        <LocalizedClientLink href={`/account/orders/details/${order.id}`}>
          <Button data-testid="order-details-link" variant="secondary">
            Ver detalle
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default OrderCard
