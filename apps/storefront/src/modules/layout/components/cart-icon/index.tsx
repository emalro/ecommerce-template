import { ShoppingCart } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** Ícono del carrito con la cantidad de productos encima. */
const CartIcon = ({ count }: { count: number }) => (
  <LocalizedClientLink
    href="/cart"
    className="relative flex h-11 w-11 items-center justify-center text-ui-fg-base"
    aria-label={`Carrito, ${count} ${count === 1 ? "producto" : "productos"}`}
    data-testid="nav-cart-link"
  >
    <ShoppingCart className="h-5 w-5" />
    <span
      aria-hidden
      className="absolute right-0 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-circle bg-accent px-1 text-xs font-bold leading-none text-accent-text ring-2 ring-ui-bg-base"
    >
      {count > 99 ? "99+" : count}
    </span>
  </LocalizedClientLink>
)

export default CartIcon
