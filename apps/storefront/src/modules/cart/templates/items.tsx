import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import Item from "@modules/cart/components/item"

type ItemsTemplateProps = {
  cart: HttpTypes.StoreCart
  freeShippingFrom: number
}

const ItemsTemplate = ({ cart, freeShippingFrom }: ItemsTemplateProps) => {
  // Misma base que la promoción de envío gratis: total de productos.
  const missing = freeShippingFrom - (cart.item_total ?? 0)

  return (
    <div className="rounded-large border border-ui-border-base bg-card">
      <h1 className="border-b border-ui-border-base px-5 py-4 text-xl">Carrito</h1>
      <ul className="divide-y divide-ui-border-base">
        {[...(cart.items ?? [])]
          .sort((a, b) => ((a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1))
          .map((item) => (
            <Item key={item.id} item={item} currencyCode={cart.currency_code} />
          ))}
      </ul>
      {freeShippingFrom > 0 && (
        <div className="border-t border-ui-border-base px-5 py-4 txt-medium" data-testid="free-shipping">
          <progress
            className="mb-2 h-1.5 w-full accent-[#0a6b39]"
            max={freeShippingFrom}
            value={Math.min(cart.item_total ?? 0, freeShippingFrom)}
            aria-label="Avance hacia el envío gratis"
          />
          <p>
            {missing > 0
              ? `Te faltan ${convertToLocale({ amount: missing, currency_code: cart.currency_code })} para el envío gratis.`
              : "Tenés envío gratis."}
          </p>
        </div>
      )}
    </div>
  )
}

export default ItemsTemplate
