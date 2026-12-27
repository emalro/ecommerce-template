import { existsSync } from "fs"
import { join } from "path"
import { BRANDS, CATEGORIES, PRODUCTS } from "../demo-catalog-data"

it("el catálogo de demostración es consistente", () => {
  const handles = PRODUCTS.map((p) => p.handle)
  expect(new Set(handles).size).toBe(handles.length)

  const categories = CATEGORIES.map(([, handle]) => handle)
  CATEGORIES.forEach(([, , parent]) => parent && expect(categories).toContain(parent))

  for (const product of PRODUCTS) {
    expect(categories).toContain(product.category)
    expect(Object.keys(BRANDS)).toContain(product.brand)
    expect(product.colors.every(Boolean)).toBe(true)
    for (const image of product.images) {
      expect(existsSync(join(__dirname, "../../../static", image))).toBe(true)
    }
  }
})
