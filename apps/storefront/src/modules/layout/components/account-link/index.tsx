"use client"

import { retrieveCustomer } from "@lib/data/customer"
import { MapPin, User } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { usePathname } from "next/navigation"
import { useEffect, useState } from "react"

/** La dirección principal, si tiene alguna cargada, y el acceso a la cuenta. */
const AccountLink = ({
  customer: serverCustomer,
}: {
  customer: HttpTypes.StoreCustomer | null
}) => {
  // Las páginas estáticas no ven la cookie de sesión: se vuelve a leer en el navegador.
  const [customer, setCustomer] = useState(serverCustomer)
  const pathname = usePathname()

  useEffect(() => {
    retrieveCustomer()
      .then(setCustomer)
      .catch(() => {})
  }, [serverCustomer, pathname])

  const address =
    customer?.addresses?.find((a) => a.is_default_shipping) ??
    customer?.addresses?.[0]

  return (
    <div className="flex items-center gap-x-4 min-w-0">
      {address && (
        <LocalizedClientLink
          href="/account/addresses"
          className="hidden small:flex items-center gap-x-1 max-w-[200px] leading-tight"
          data-testid="nav-default-address"
        >
          <MapPin className="shrink-0" />
          <span className="min-w-0">
            <span className="block text-ui-fg-muted">Enviar a</span>
            <span className="block truncate text-ui-fg-base">
              {[address.address_1, address.city].filter(Boolean).join(", ")}
            </span>
          </span>
        </LocalizedClientLink>
      )}
      <LocalizedClientLink
        href="/account"
        className="flex h-11 min-w-11 items-center justify-center gap-x-2 text-ui-fg-base"
        aria-label={customer ? "Mi cuenta" : "Ingresar"}
        data-testid="nav-account-link"
      >
        <User />
        <span className="hidden small:inline">
          {customer ? customer.first_name || "Mi cuenta" : "Ingresar"}
        </span>
      </LocalizedClientLink>
    </div>
  )
}

export default AccountLink
