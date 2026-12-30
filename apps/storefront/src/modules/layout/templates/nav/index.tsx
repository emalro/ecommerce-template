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
import CategoryMenu from "@modules/layout/components/category-menu"
import CartIcon from "@modules/layout/components/cart-icon"
import Search from "@modules/layout/components/search"
import SideMenu from "@modules/layout/components/side-menu"
import AccountLink from "@modules/layout/components/account-link"
import ThemeToggle from "@modules/layout/components/theme-toggle"
import MenuLink from "@modules/layout/components/menu-link"
import WithdrawalLink from "@modules/layout/components/withdrawal-link"

export default async function Nav() {
  const { name, menu } = await getStoreConfig()
  const [regions, locales, currentLocale, categories, customer] = await Promise.all([
    listRegions().then((regions: StoreRegion[]) => regions),
    listLocales(),
    getLocale(),
    listCategories(),
    retrieveCustomer(),
  ])

  const allTopCategories = categories?.filter((c) => !c.parent_category) ?? []
  const topCategories = allTopCategories.slice(0, 8)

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

          <div className="order-last w-full pb-2 small:order-none small:w-auto small:flex-1 small:pb-0">
            <Search />
          </div>

          <div className="h-14 flex items-center gap-x-1 small:gap-x-4 ml-auto">
            <AccountLink customer={customer} />
            <Suspense fallback={<CartIcon count={0} />}>
              <CartButton />
            </Suspense>
            <ThemeToggle />
          </div>
        </nav>
        <div className="content-container flex flex-col small:flex-row small:items-center small:gap-x-6 pb-2 txt-small text-ui-fg-subtle">
        <div className="flex min-w-0 gap-x-6 overflow-x-auto no-scrollbar whitespace-nowrap">
          {menu.top
            .filter((item) => item.show)
            .map((item) => {
              if (item.id === "category-button") {
                return <CategoryMenu key={item.id} categories={allTopCategories} />
              }
              if (item.id === "categories") {
                return topCategories.map((c) => (
                  <LocalizedClientLink
                    key={c.id}
                    href={`/categories/${c.handle}`}
                    className="py-1 hover:text-ui-fg-base"
                  >
                    {c.name}
                  </LocalizedClientLink>
                ))
              }
              return <MenuLink key={item.id} item={item} className="py-1 hover:text-ui-fg-base" />
            })}
        </div>
          {/* Fuera de la fila que se desliza, para que en el celular no quede escondido. */}
          <div className="self-center small:ml-auto empty:hidden">
            <WithdrawalLink />
          </div>
        </div>
      </header>
    </div>
  )
}
