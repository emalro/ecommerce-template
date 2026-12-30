import { buildGroups, matches, parseFilters } from "../catalog-filters"
import { linkCatalog } from "../link-catalog"

test("cuenta como la tienda: subcategoría, precio más bajo y oferta", () => {
  const variant = (amount: number, original: number, color: string) => ({
    calculated_price: { calculated_amount: amount, original_amount: original },
    options: [{ value: color, option: { title: "Color" } }],
  })
  const items = linkCatalog(
    [{ id: "p", created_at: "2026-01-01", categories: [{ id: "hija" }], variants: [variant(200, 200, "Negro"), variant(100, 150, "Bordó")] }],
    [
      { id: "madre", name: "Ropa", handle: "ropa" },
      { id: "hija", name: "Buzos", handle: "buzos", parent_category_id: "madre" },
    ]
  )
  const filters = parseFilters({ categoria: "ropa", color: "bordo", oferta: "1" }, buildGroups(items))

  expect(items[0]).toMatchObject({ price: 100, original: 150 })
  expect(matches(items[0], filters)).toBe(true)
})
