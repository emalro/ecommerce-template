"use client"

import { ChevronDownMini } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import HoverMenu from "@modules/layout/components/hover-menu"

type Category = HttpTypes.StoreProductCategory

const CategoryLink = ({ category, bold }: { category: Category; bold?: boolean }) => (
  <LocalizedClientLink
    href={`/categories/${category.handle}`}
    className={`block py-1 hover:text-ui-fg-base ${bold ? "font-semibold text-ui-fg-base" : ""}`}
  >
    {category.name}
  </LocalizedClientLink>
)

/** Una columna por categoría con subcategorías; las demás comparten la última. */
const CategoryMenu = ({ categories }: { categories: Category[] }) => {
  const groups = categories.filter((c) => c.category_children?.length)
  const singles = categories.filter((c) => !c.category_children?.length)

  return (
    // Sin "relative": el panel se ubica respecto del header y no lo recorta la fila con scroll.
    <HoverMenu
      trigger={(open, toggle) => (
        <button
          type="button"
          className="flex items-center gap-1 py-1 font-semibold text-ui-fg-base"
          aria-expanded={open}
          onClick={toggle}
        >
          Categorías
          <ChevronDownMini />
        </button>
      )}
    >
      <div className="absolute inset-x-0 top-full z-50 max-h-[70vh] overflow-y-auto whitespace-normal border-b border-ui-border-base bg-card shadow-elevation-flyout">
        <div className="content-container grid grid-cols-2 gap-x-6 gap-y-5 py-5 small:flex small:gap-x-20">
          {groups.map((parent) => (
            <div key={parent.id}>
              <CategoryLink category={parent} bold />
              {parent.category_children.map((child) => (
                <CategoryLink key={child.id} category={child} />
              ))}
            </div>
          ))}
          {singles.length > 0 && (
            <div>
              {singles.map((c) => (
                <CategoryLink key={c.id} category={c} bold />
              ))}
            </div>
          )}
        </div>
      </div>
    </HoverMenu>
  )
}

export default CategoryMenu
