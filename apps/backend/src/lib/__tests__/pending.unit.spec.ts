import { lowStock, pendingOrders } from "../pending"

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
  expect(lowStock([variant(10, 8)])[0].label).toBe("Remera (M): quedan 2")
  expect(lowStock([variant(10, 0), variant(0, 0, false)])).toEqual([])
})
