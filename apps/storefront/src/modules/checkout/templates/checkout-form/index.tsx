import { isCash } from "@lib/constants"
import { listCartShippingMethods } from "@lib/data/fulfillment"
import { listCartPaymentMethods } from "@lib/data/payment"
import { HttpTypes } from "@medusajs/types"
import Addresses from "@modules/checkout/components/addresses"
import Payment from "@modules/checkout/components/payment"
import Review from "@modules/checkout/components/review"
import Shipping from "@modules/checkout/components/shipping"

export default async function CheckoutForm({
  cart,
  customer,
}: {
  cart: HttpTypes.StoreCart | null
  customer: HttpTypes.StoreCustomer | null
}) {
  if (!cart) {
    return null
  }

  const shippingMethods = await listCartShippingMethods(cart.id)
  const paymentMethods = await listCartPaymentMethods(cart.region?.id ?? "")

  if (!shippingMethods || !paymentMethods) {
    return null
  }

  // El efectivo se ofrece solo si el pedido se retira; el backend lo vuelve a controlar.
  const chosen = cart.shipping_methods?.at(-1)?.shipping_option_id
  const pickup = shippingMethods.some(
    (option) =>
      option.id === chosen &&
      (option as { service_zone?: { fulfillment_set?: { type?: string } } }).service_zone?.fulfillment_set?.type === "pickup"
  )

  return (
    <div className="w-full grid grid-cols-1 gap-y-8">
      <Addresses cart={cart} customer={customer} />

      <Shipping cart={cart} availableShippingMethods={shippingMethods} />

      <Payment cart={cart} availablePaymentMethods={paymentMethods.filter((m) => pickup || !isCash(m.id))} />

      <Review cart={cart} />
    </div>
  )
}
