import { selectAbandoned } from "../abandoned-carts"
import { abandonedCartEmail } from "../emails"

const now = Date.parse("2026-12-29T12:00:00Z")
const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString()
const cart = (id: string, email: string | null, days: number) => ({
  id,
  email,
  currency_code: "ars",
  items: [{ variant_id: "variant_1", product_title: "Buzo", quantity: 2, unit_price: 100, updated_at: daysAgo(days) }],
})

it("elige solo carritos quietos, con email, sin compra posterior, uno por email", () => {
  const result = selectAbandoned(
    [
      cart("ok", "a@x.test", 2),
      cart("viejo-del-mismo", "A@x.test", 5),
      cart("reciente", "b@x.test", 0.5),
      cart("muy-viejo", "c@x.test", 40),
      cart("sin-email", null, 2),
      cart("ya-compro", "d@x.test", 3),
      cart("compro-antes", "e@x.test", 3),
    ],
    [
      { email: "D@x.test", created_at: daysAgo(1) },
      { email: "e@x.test", created_at: daysAgo(10) },
    ],
    now
  )
  expect(result.map((c) => c.id)).toEqual(["ok", "compro-antes"])
  expect(result[0].total).toBe(200)
})

it("escapa los nombres en el email", () => {
  const { html } = abandonedCartEmail({
    storeName: "Nimbo",
    currency: "ars",
    total: 100,
    link: "http://localhost:8000/buy/variant_1:1",
    items: [{ title: "<b>x</b>", quantity: 1, total: 100 }],
  })
  expect(html).not.toContain("<b>x</b>")
})
