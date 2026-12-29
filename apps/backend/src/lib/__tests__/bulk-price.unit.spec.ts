import { newPrice, planChange, planToken, variationByCategory } from "../bulk-price"

const product = {
  id: "p1",
  title: "Remera",
  collection: { id: "col", title: "Nimbo" },
  categories: [{ id: "rem", name: "Remeras" }],
  variants: [{
    id: "v1",
    price_set: {
      id: "s1",
      prices: [
        { id: "a", amount: 18000, currency_code: "ars" },
        { id: "oferta", amount: 15000, currency_code: "ars", price_list_id: "pl" },
        { id: "usd", amount: 20, currency_code: "usd" },
      ],
    },
  }],
}

it("redondea a $100 sin dejar nunca un precio en cero", () => {
  expect(newPrice(22500, 10, true)).toBe(24800)
  expect(newPrice(15900, 10, false)).toBe(17490)
  expect(newPrice(40, -10, true)).toBe(36)
})

it("cambia solo el precio normal en pesos y respeta los filtros", () => {
  const items = planChange([product], { percent: 10, round: true })
  expect(items.map((i) => [i.price_id, i.before, i.after])).toEqual([["a", 18000, 19800]])
  expect(planChange([product], { percent: 10, round: true, categoryIds: ["otra"] })).toEqual([])
  expect(planChange([product], { percent: 10, round: true, collectionId: "otra" })).toEqual([])
  expect(planToken(items)).toBe("a:18000:19800")
})

it("compone los cambios sucesivos por categoría", () => {
  const up = planChange([product], { percent: 10, round: false })
  const again = [{ ...up[0], before: 19800, after: 21780 }]
  expect(variationByCategory([{ items: up }, { items: again }])).toEqual([
    { category: "Remeras", percent: 21 },
  ])
})
