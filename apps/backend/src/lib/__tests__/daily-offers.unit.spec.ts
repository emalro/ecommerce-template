import { changedSince, endingToday } from "../daily-offers"

const now = Date.parse("2026-12-27T12:00:00Z")
const at = (hours: number) => new Date(now + hours * 3_600_000)

describe("ofertas del día", () => {
  it("toma solo las vigentes que vencen dentro de 24 horas", () => {
    const lists = [
      { id: "hoy", ends_at: at(5) },
      { id: "vencida", ends_at: at(-1) },
      { id: "semana", ends_at: at(48) },
      { id: "futura", starts_at: at(1), ends_at: at(5) },
      { id: "sin-fin" },
    ]
    expect(endingToday(lists, now).map((l) => l.id)).toEqual(["hoy"])
  })

  it("detecta una lista recién vencida y no una vieja", () => {
    expect(changedSince([{ id: "a", ends_at: at(-0.01) }], 120_000, now)).toBe(true)
    expect(changedSince([{ id: "a", ends_at: at(-1) }], 120_000, now)).toBe(false)
  })
})
