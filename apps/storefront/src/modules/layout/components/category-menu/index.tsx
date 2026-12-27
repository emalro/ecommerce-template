"use client"

import { Popover, PopoverButton, PopoverPanel } from "@headlessui/react"
import { ChevronDownMini } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** Todas las categorías, con sus subcategorías, en columnas. */
const CategoryMenu = ({ categories }: { categories: HttpTypes.StoreProductCategory[] }) => (
  // Sin "relative": el panel se ubica respecto del header y no lo recorta la fila con scroll.
  <Popover>
    <PopoverButton className="flex items-center gap-1 py-1 font-semibold text-ui-fg-base">
      Categorías
      <ChevronDownMini />
    </PopoverButton>
    <PopoverPanel className="absolute inset-x-0 top-full z-50 max-h-[70vh] overflow-y-auto whitespace-normal border-b border-ui-border-base bg-card shadow-elevation-flyout">
      {({ close }) => (
        <ul className="content-container grid grid-cols-2 gap-x-6 gap-y-5 py-5 small:grid-cols-4 large:grid-cols-6">
          {categories.map((parent) => (
            <li key={parent.id}>
              <LocalizedClientLink
                href={`/categories/${parent.handle}`}
                onClick={() => close()}
                className="block py-1 font-semibold text-ui-fg-base"
              >
                {parent.name}
              </LocalizedClientLink>
              <ul>
                {parent.category_children?.map((child) => (
                  <li key={child.id}>
                    <LocalizedClientLink
                      href={`/categories/${child.handle}`}
                      onClick={() => close()}
                      className="block py-1 hover:text-ui-fg-base"
                    >
                      {child.name}
                    </LocalizedClientLink>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </PopoverPanel>
  </Popover>
)

export default CategoryMenu
