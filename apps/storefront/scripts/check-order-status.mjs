// node --experimental-strip-types scripts/check-order-status.mjs
import assert from "node:assert/strict"
import { orderStatus } from "../src/modules/order/order-status.ts"

const label = (o) => orderStatus(o).label
assert.equal(label({ status: "canceled", fulfillment_status: "shipped" }), "Cancelado")
assert.equal(label({ fulfillment_status: "delivered", payment_status: "captured" }), "Entregado")
assert.equal(label({ fulfillment_status: "shipped", payment_status: "authorized" }), "Enviado")
assert.equal(label({ fulfillment_status: "not_fulfilled", payment_status: "authorized" }), "Pago pendiente")
assert.equal(label({ fulfillment_status: "not_fulfilled", payment_status: "captured" }), "En preparación")
console.log("ok")
