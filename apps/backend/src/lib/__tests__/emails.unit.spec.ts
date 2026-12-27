/// <reference types="jest" />
import { orderEmail, transferEmail, shippedEmail, withdrawalNotice, withdrawalReceipt } from "../emails"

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
  expect(orderEmail({ ...order, transfer: {}, contactEmail: "v@t.example" }).html).toContain("comprobante a")
  expect(withdrawalReceipt("T", "ARR-1").html).toContain("ARR-1")
})

test("el email de vinculación lleva el enlace y la advertencia", () => {
  const { html } = transferEmail("T", 1, "http://tienda/ar/order/o/transfer/t")
  expect(html).toContain('href="http://tienda/ar/order/o/transfer/t"')
  expect(html).toContain("solo si fuiste vos")
})

test("el email de envío solo enlaza URLs http", () => {
  const { html } = shippedEmail("T", 1, [
    { tracking_number: "AB1", tracking_url: "javascript:alert(1)" },
    { tracking_number: "CD2", tracking_url: "https://correo/CD2" },
  ])
  expect(html).toContain("<strong>AB1</strong>")
  expect(html).not.toContain("javascript:")
  expect(html).toContain('href="https://correo/CD2"')
})
