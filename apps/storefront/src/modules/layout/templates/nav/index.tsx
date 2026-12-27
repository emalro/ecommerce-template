import { getStoreConfig } from "@lib/data/store"
import { Suspense } from "react"

import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { listCategories } from "@lib/data/categories"
import { retrieveCustomer } from "@lib/data/customer"
import { StoreRegion } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import AccountLink from "@modules/layout/components/account-link"
import ThemeToggle from "@modules/layout/components/theme-toggle"

export default async function Nav() {
  const { name } = await getStoreConfig()
  const [regions, locales, currentLocale, categories, customer] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    listCategories(),
    retrieveCustomer(),
  ])

  const topCategories = categories?.filter((c) => !c.parent_category).slice(0, 6) ?? []

  return (
    <div className="sticky top-0 inset-x-0 z-50">
      <header className="relative mx-auto border-b bg-card border-ui-border-base">
        <nav className="content-container flex flex-wrap items-center gap-x-4 small:gap-x-8 text-ui-fg-subtle text-small-regular">
          <div className="small:hidden h-14 flex items-center">
            <SideMenu regions={regions} locales={locales} currentLocale={currentLocale} storeName={name} />
          </div>

          <LocalizedClientLink
            href="/"
            className="h-14 flex items-center text-2xl font-extrabold text-accent-link"
            data-testid="nav-store-link"
          >
            {name}
          </LocalizedClientLink>

          <div className="order-last w-full pb-2 small:order-none small:w-auto small:flex-1 small:max-w-[640px] small:pb-0">
            <Search />
          </div>

          <div className="h-14 flex items-center gap-x-2 small:gap-x-6 ml-auto">
            <ThemeToggle />
            <AccountLink customer={customer} />
            <Suspense
              fallback={
                <LocalizedClientLink
                  className="hover:text-ui-fg-base flex gap-2"
                  href="/cart"
                  data-testid="nav-cart-link"
                >
                  Carrito (0)
                </LocalizedClientLink>
              }
            >
              <CartButton />
            </Suspense>
          </div>
        </nav>
        <div className="content-container flex gap-x-6 overflow-x-auto no-scrollbar whitespace-nowrap pb-2 txt-small text-ui-fg-subtle">
          <LocalizedClientLink href="/store" className="py-1 hover:text-ui-fg-base">
            Todos los productos
          </LocalizedClientLink>
          {topCategories.map((c) => (
            <LocalizedClientLink
              key={c.id}
              href={`/categories/${c.handle}`}
              className="py-1 hover:text-ui-fg-base"
            >
              {c.name}
            </LocalizedClientLink>
          ))}
          <LocalizedClientLink href="/offers" className="py-1 hover:text-ui-fg-base">
            Ofertas
          </LocalizedClientLink>
        </div>
      </header>
    </div>
  )
}
