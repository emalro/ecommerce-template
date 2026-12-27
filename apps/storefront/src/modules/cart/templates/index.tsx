import ItemsTemplate from "./items"
import Summary from "./summary"
import EmptyCartMessage from "../components/empty-cart-message"
import SignInPrompt from "../components/sign-in-prompt"
import { HttpTypes } from "@medusajs/types"

const CartTemplate = ({
  cart,
  customer,
  freeShippingFrom,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
  freeShippingFrom: number
}) => {
  return (
    <div className="py-6 small:py-10">
      <div className="content-container" data-testid="cart-container">
        {cart?.items?.length ? (
          <div className="grid grid-cols-1 items-start gap-4 small:grid-cols-[minmax(0,1fr)_380px]">
            <div className="flex flex-col gap-4">
              {!customer && (
                <div className="rounded-large border border-ui-border-base bg-card p-5">
                  <SignInPrompt />
                </div>
              )}
              <ItemsTemplate cart={cart} freeShippingFrom={freeShippingFrom} />
            </div>
            {cart.region && (
              <div className="rounded-large border border-ui-border-base bg-card p-5 small:sticky small:top-32">
                <Summary cart={cart} />
              </div>
            )}
          </div>
        ) : (
          <EmptyCartMessage />
        )}
      </div>
    </div>
  )
}

export default CartTemplate
