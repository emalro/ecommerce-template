import { DEFAULT_RULES, RiskOrder, riskReasons } from "../risk"

const order = (n: number, extra: Partial<RiskOrder> & { dni?: string; name?: string } = {}): RiskOrder => ({
  id: `o${n}`,
  display_id: n,
  email: `c${n}@example.test`,
  created_at: new Date(2026, 0, n),
  total: 100,
  shipping_address: { first_name: extra.name ?? "Ana Pérez", address_1: `Calle ${n}`, postal_code: "1000", metadata: { dni: extra.dni ?? `3000000${n}` } },
  ...extra,
})

const titles = (orders: RiskOrder[], id: string, disputed: string[] = [], rules = DEFAULT_RULES) =>
  riskReasons(orders, new Set(disputed), rules)(id).map((r) => r.title)

describe("riskReasons", () => {
  it("no marca una compra común", () => {
    expect(titles([order(1), order(2)], "o2")).toEqual([])
  })

  it("marca el contracargo anterior por DNI, email o dirección", () => {
    const orders = [order(1, { dni: "20111222" }), order(2, { dni: "20.111.222" })]
    expect(titles(orders, "o2", ["o1"])).toEqual(["Contracargo anterior con el mismo DNI"])
    expect(titles(orders, "o2", ["o1"], { ...DEFAULT_RULES, chargeback: false })).toEqual([])
  })

  it("no confunde departamentos de un mismo edificio", () => {
    const at = (n: number, apartment: string) =>
      order(n, { shipping_address: { address_1: "Calle 1", postal_code: "1000", metadata: { apartment } } })
    expect(titles([at(1, "A"), at(2, "B")], "o2", ["o1"])).toEqual([])
    expect(titles([at(1, "A"), at(2, "a")], "o2", ["o1"])).toEqual(["Contracargo anterior con la misma dirección"])
  })

  it("distingue otro nombre de un segundo nombre", () => {
    const first = order(1, { dni: "20111222", name: "Ana Pérez" })
    expect(titles([first, order(2, { dni: "20111222", name: "ana maria perez" })], "o2")).toEqual([])
    expect(titles([first, order(2, { dni: "20111222", name: "Luis Gómez" })], "o2")).toEqual(["El mismo DNI con otro nombre"])
  })

  it("compara el titular de la tarjeta con el comprador", () => {
    const paid = (card_holder: string) => titles([order(1, { card_holder, name: "Ana María Pérez" })], "o1")
    expect(paid("PEREZ ANA")).toEqual([])
    expect(paid("ANA M PEREZ")).toEqual([])
    expect(paid("LUIS PEREZ")).toEqual(["Titular de la tarjeta distinto del comprador"])
  })

  it("marca varios pedidos seguidos", () => {
    const at = (min: number) => ({ email: "x@example.test", created_at: new Date(2026, 0, 1, 10, min) })
    const orders = [order(1, at(0)), order(2, at(3)), order(3, at(6))]
    expect(titles(orders, "o2")).toEqual([])
    expect(titles(orders, "o3")).toEqual(["Varios pedidos en poco tiempo"])
  })

  it("marca una primera compra muy grande solo con historial suficiente", () => {
    const history = [1, 2, 3, 4, 5].map((n) => order(n))
    expect(titles([...history, order(6, { total: 500 })], "o6")).toEqual(["Primera compra con monto alto"])
    expect(titles([...history.slice(1), order(6, { total: 500 })], "o6")).toEqual([])
  })
})
