import { statistics, toCsv } from "../statistics"

const order = (display_id: number, created_at: string, amount: number, extra = {}) => ({
  display_id,
  created_at,
  email: "ana@example.com",
  status: "pending",
  payment_collections: [{ captured_amount: amount, payments: [{ provider_id: "pp_system_default" }] }],
  items: [{ product_id: "p1", product_title: "Buzo", quantity: 2, total: amount }],
  ...extra,
})

describe("statistics", () => {
  const now = new Date("2026-12-28T15:00:00Z")
  const result = statistics(
    [
      // 01:00 UTC del 28 todavía es 27 en Argentina.
      order(3, "2026-12-28T01:00:00Z", 100),
      order(2, "2026-12-22T15:00:00Z", 50, { email: "ANA@example.com" }),
      order(1, "2026-12-15T15:00:00Z", 30),
      order(4, "2026-12-27T15:00:00Z", 999, { status: "canceled" }),
      order(5, "2026-12-27T15:00:00Z", 0, { payment_status: "authorized", total: 70 }),
    ],
    7,
    now
  )

  it("suma solo lo cobrado del período y lo compara con el anterior", () => {
    expect(result.total).toBe(150)
    expect(result.orders).toBe(2)
    expect(result.average).toBe(75)
    expect(result.previous.total).toBe(30)
    expect(result.repeat).toBe(100)
    expect(result.previous.repeat).toBe(0)
    expect(result.unpaid).toEqual({ orders: 1, total: 70 })
    expect(result.byDay).toHaveLength(7)
    expect(result.byDay.find((d) => d.date === "2026-12-27")?.total).toBe(100)
    expect(result.products).toEqual([{ id: "p1", title: "Buzo", units: 4, total: 150 }])
    expect(result.payments).toEqual([{ name: "Transferencia", total: 150 }])
  })

  it("no deja que un email se ejecute como fórmula en Excel", () => {
    const csv = toCsv([{ ...result.rows[0], email: "=1+1", collected: 10.5 }])
    expect(csv).toContain("\"'=1+1\"")
    expect(csv).toContain('"10,5"')
  })
})
