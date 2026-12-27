"use client"

import { retrieveCustomer, signout } from "@lib/data/customer"
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react"
import { ChevronDownMini, MapPin, User } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useParams, usePathname } from "next/navigation"
import { useEffect, useState } from "react"

const ACCOUNT_LINKS = [
  ["Mis compras", "/account/orders"],
  ["Perfil", "/account/profile"],
  ["Direcciones", "/account/addresses"],
]

const trigger = "flex h-11 min-w-11 items-center justify-center gap-x-2 text-ui-fg-base"
const item = "block w-full px-4 py-2 text-left data-[focus]:bg-photo"

/** La dirección principal, si tiene alguna cargada, y el acceso a la cuenta. */
const AccountLink = ({
  customer: serverCustomer,
}: {
  customer: HttpTypes.StoreCustomer | null
}) => {
  // Las páginas estáticas no ven la cookie de sesión: se vuelve a leer en el navegador.
  const [customer, setCustomer] = useState(serverCustomer)
  const pathname = usePathname()
  const { countryCode } = useParams<{ countryCode: string }>()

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
      {customer ? (
        <Menu as="div" className="relative">
          <MenuButton
            className={trigger}
            aria-label="Mi cuenta"
            data-testid="nav-account-link"
          >
            <User className="h-5 w-5" />
            <span className="hidden small:inline">{customer.first_name || "Mi cuenta"}</span>
            <ChevronDownMini className="hidden small:block" />
          </MenuButton>
          <MenuItems className="absolute right-0 top-full z-50 w-48 rounded-base border border-ui-border-base bg-card py-1 text-ui-fg-base shadow-elevation-flyout focus:outline-none">
            {ACCOUNT_LINKS.map(([label, href]) => (
              <MenuItem key={href}>
                <LocalizedClientLink href={href} className={item}>
                  {label}
                </LocalizedClientLink>
              </MenuItem>
            ))}
            <MenuItem>
              <button
                type="button"
                className={`${item} border-t border-ui-border-base`}
                onClick={() => signout(countryCode)}
                data-testid="nav-logout-button"
              >
                Cerrar sesión
              </button>
            </MenuItem>
          </MenuItems>
        </Menu>
      ) : (
        <LocalizedClientLink
          href="/account"
          className={trigger}
          aria-label="Ingresar"
          data-testid="nav-account-link"
        >
          <User className="h-5 w-5" />
          <span className="hidden small:inline">Ingresar</span>
        </LocalizedClientLink>
      )}
    </div>
  )
}

export default AccountLink
