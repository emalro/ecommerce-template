import { daysLeft, evidence, Facts } from "../chargeback"

const facts: Facts = {
  operation: "123",
  captured_at: "2026-12-01T12:00:00Z",
  paid: 100,
  total: 100,
  currency: "ars",
  buyer: { name: "Ana", dni: "30000000", email: "a@example.test", phone: "", address: "" },
  tracking: [],
  files: [],
  missing_files: ["guía del correo"],
  history: [],
  products: ["1 × Remera"],
}

describe("evidence", () => {
  it("ordena según el motivo", () => {
    expect(evidence(facts, "not_received")[0].key).toBe("shipment")
    expect(evidence(facts, "unrecognized")[0].key).toBe("history")
    expect(evidence(facts, "other")).toHaveLength(7)
  })

  it("marca lo que falta", () => {
    const ok = Object.fromEntries(evidence(facts, "other").map((s) => [s.key, s.ok]))
    expect(ok).toMatchObject({ payment: true, buyer: true, terms: false, shipment: false, files: false })
  })

  it("avisa si lo cobrado no coincide", () => {
    expect(evidence({ ...facts, paid: 120 }, "other")[0].ok).toBe(false)
  })

  it("cuenta los días hasta el vencimiento", () => {
    const now = new Date("2026-12-30T12:00:00Z")
    expect(daysLeft("2027-01-02T12:00:00Z", now)).toBe(3)
    expect(daysLeft("2026-12-29T12:00:00Z", now)).toBe(-1)
  })
})
