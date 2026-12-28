import { lowStock, pendingOrders, setupSteps } from "../pending"

test("reparte los pedidos según pago y preparación", () => {
  const order = (id: number, payment_status: string, fulfillment_status: string, status = "pending") =>
    ({ id, display_id: id, payment_status, fulfillment_status, status })
  const result = pendingOrders([
    order(1, "authorized", "not_fulfilled"),
    order(2, "captured", "not_fulfilled"),
    order(3, "captured", "fulfilled"),
    order(4, "captured", "shipped"),
    order(5, "authorized", "not_fulfilled", "canceled"),
  ])
  expect(Object.values(result).map((list) => list.map((i) => i.href))).toEqual([
    ["/orders/1"],
    ["/orders/2"],
    ["/orders/3"],
  ])
})

test("avisa poco stock descontando lo reservado", () => {
  const variant = (stocked: number, reserved: number, manage_inventory = true) => ({
    id: "v",
    title: "M",
    manage_inventory,
    product: { id: "p", title: "Remera", status: "published" },
    inventory_items: [
      { inventory: { location_levels: [{ stocked_quantity: stocked, reserved_quantity: reserved }] } },
    ],
  })
  expect(lowStock([variant(10, 8), variant(1, 1)]).map((i) => [i.label, i.left])).toEqual([
    ["Remera (M)", 0],
    ["Remera (M)", 2],
  ])
  expect(lowStock([variant(10, 0), variant(0, 0, false)])).toEqual([])
})

test("solo las transferencias se confirman desde la lista", () => {
  const order = (provider_id: string) => ({
    id: "o",
    display_id: 1,
    status: "pending",
    payment_status: "authorized",
    fulfillment_status: "not_fulfilled",
    payment_collections: [{ payments: [{ id: "pay", provider_id }] }],
  })
  expect(pendingOrders([order("pp_system_default")]).toConfirm[0].action).toEqual({
    type: "capture",
    paymentId: "pay",
  })
  expect(pendingOrders([order("pp_mercadopago_mp")]).toConfirm[0].action).toBeUndefined()
})

test("los datos de ejemplo no cuentan como configurados", () => {
  const demo = { email: "v@nimbo.example", transfer: { alias: "nimbo.demo.alias", cbu: "0".repeat(22) } }
  expect(setupSteps({}, demo)).toHaveLength(5)
  const env = { MERCADOPAGO_ACCESS_TOKEN: "t", MICORREO_USER: "u", SMTP_URL: "smtp://x" }
  expect(setupSteps(env, { email: "a@tienda.com", transfer: { alias: "mi.alias", cbu: "" } })).toEqual([])
})
