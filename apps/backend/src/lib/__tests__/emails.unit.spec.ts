/// <reference types="jest" />
import { orderEmail, transferEmail, withdrawalNotice, withdrawalReceipt } from "../emails"

test("el texto del cliente no entra como HTML", () => {
  const { html } = withdrawalNotice({
    code: "ARR-1",
    name: "<script>x</script>",
    email: "a@b.com",
    order_number: "1",
    message: '<a href="x">',
  })
  expect(html).not.toContain("<script>")
  expect(html).not.toContain("<a ")
})

test("los datos de transferencia solo van en pedidos por transferencia", () => {
  const order = { storeName: "T", displayId: 1, currency: "ars", total: 100, items: [] }
  expect(orderEmail(order).html).not.toContain("transferí")
  expect(orderEmail({ ...order, transfer: { alias: "mi.alias" } }).html).toContain("mi.alias")
  expect(withdrawalReceipt("T", "ARR-1").html).toContain("ARR-1")
})

test("el email de vinculación lleva el enlace y la advertencia", () => {
  const { html } = transferEmail("T", 1, "http://tienda/ar/order/o/transfer/t")
  expect(html).toContain('href="http://tienda/ar/order/o/transfer/t"')
  expect(html).toContain("solo si fuiste vos")
})
