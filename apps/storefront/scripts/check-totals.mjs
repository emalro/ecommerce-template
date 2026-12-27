// node --experimental-strip-types scripts/check-totals.mjs
import assert from "node:assert/strict"
import { breakdown } from "../src/lib/util/totals.ts"

// Envío gratis por promoción y un producto en oferta.
const b = breakdown({
  total: 26600,
  tax_total: 4616.53,
  shipping_total: 0,
  original_shipping_total: 11000,
  items: [
    { quantity: 2, unit_price: 13300, compare_at_unit_price: 19000, original_total: 26600 },
  ],
})

assert.equal(b.products, 38000)
assert.equal(b.offers, 11400)
assert.equal(b.coupons, 0)
assert.equal(b.products - b.offers + b.shipping - b.coupons, b.total)
assert.equal(b.subtotal + b.tax, b.total)
assert.equal(b.savings, 22400)

// Con cupón y envío pago.
const c = breakdown({
  total: 14000,
  shipping_total: 6000,
  items: [{ quantity: 1, unit_price: 10000, original_total: 10000 }],
})
assert.equal(c.coupons, 2000)
assert.equal(c.savings, 2000)
console.log("ok")
