import { campaignState, listTakenBy, timeLeft } from "../campaigns"

const now = Date.parse("2027-11-28T12:00:00Z")
const past = "2027-11-26T00:00:00Z"
const future = "2027-12-02T00:00:00Z"

describe("campañas", () => {
  it("sabe en qué estado está", () => {
    expect(campaignState({}, now)).toBe("live")
    expect(campaignState({ starts_at: past, ends_at: future }, now)).toBe("live")
    expect(campaignState({ starts_at: future }, now)).toBe("scheduled")
    expect(campaignState({ ends_at: past }, now)).toBe("ended")
    expect(campaignState({ paused: true, ends_at: future }, now)).toBe("paused")
  })

  it("no deja compartir una lista de precios entre campañas sin terminar", () => {
    const campaigns = [
      { id: "a", price_list_id: "pl", ends_at: past },
      { id: "b", price_list_id: "pl", starts_at: future },
    ]
    expect(listTakenBy(campaigns, "pl", "c", now)?.id).toBe("b")
    expect(listTakenBy(campaigns, "pl", "b", now)).toBeUndefined()
  })
})

describe("timeLeft", () => {
  const now = Date.parse("2027-01-10T00:00:00Z")

  it("cuenta días u horas según falte para empezar o terminar", () => {
    expect(timeLeft({ ends_at: "2027-01-15T00:00:00Z" }, now)).toBe("Termina en 5 días")
    expect(timeLeft({ starts_at: "2027-01-10T01:00:00Z" }, now)).toBe("Empieza en 1 hora")
    expect(timeLeft({}, now)).toBe("")
  })
})
