import { cropRect, SIZES } from "../crop"

describe("cropRect", () => {
  const photo = { width: 4000, height: 3000 }

  it("toma todo el ancho y centra en alto", () => {
    const r = cropRect(photo, SIZES.desktop)
    expect([r.x, r.width]).toEqual([0, 4000])
    expect(r.height).toBeCloseTo(1041.67, 1)
    expect(r.y).toBeCloseTo((3000 - r.height) / 2)
  })

  it("con zoom y posición no se sale de la foto", () => {
    const r = cropRect(photo, SIZES.mobile, 2, 9, -1)
    expect(r.x + r.width).toBeCloseTo(4000)
    expect(r.y).toBe(0)
    expect(r.width / r.height).toBeCloseTo(780 / 560)
  })
})
