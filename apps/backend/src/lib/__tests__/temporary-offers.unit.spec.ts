import { changedSince, pricesAreStale, temporary } from "../temporary-offers"

const now = Date.parse("2026-12-27T12:00:00Z")
const at = (hours: number) => new Date(now + hours * 3_600_000)

describe("ofertas temporales", () => {
  it("toma las vigentes con fecha de fin, sin límite de días", () => {
    const lists = [
      { id: "hoy", ends_at: at(5) },
      { id: "vencida", ends_at: at(-1) },
      { id: "semana", ends_at: at(48) },
      { id: "futura", starts_at: at(1), ends_at: at(5) },
      { id: "sin-fin" },
    ]
    expect(temporary(lists, now).map((l) => l.id)).toEqual(["hoy", "semana"])
  })

  it("detecta una lista recién vencida y no una vieja", () => {
    expect(changedSince([{ id: "a", ends_at: at(-0.01) }], 120_000, now)).toBe(true)
    expect(changedSince([{ id: "a", ends_at: at(-1) }], 120_000, now)).toBe(false)
  })

  it("recalcula un carrito anterior al vencimiento, salvo con un pago recién iniciado", () => {
    const lists = [{ id: "a", ends_at: at(-1) }]
    const before = [{ updated_at: at(-2) }]
    expect(pricesAreStale(lists, before, [], now)).toBe(true)
    expect(pricesAreStale(lists, [{ updated_at: at(-0.5) }], [], now)).toBe(false)
    expect(pricesAreStale(lists, before, [{ created_at: at(-0.2) }], now)).toBe(false)
    expect(pricesAreStale(lists, before, [{ created_at: at(-2) }], now)).toBe(true)
  })
})
