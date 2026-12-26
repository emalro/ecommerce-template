import { rateLimit } from "../rate-limit"

test("corta por clave al pasar el máximo y se libera al vencer", () => {
  jest.useFakeTimers()
  const limit = rateLimit(2, 15, (req) => (req.body as { id: string }).id)
  const call = (id: string) => {
    let status = 200
    const res = { status: (s: number) => ((status = s), { json: () => {} }) }
    limit({ body: { id } } as never, res as never, () => {})
    return status
  }

  expect([call("a@x.com"), call("A@x.com "), call("a@x.com")]).toEqual([200, 200, 429])
  expect(call("b@x.com")).toBe(200)
  jest.advanceTimersByTime(15 * 60_000)
  expect(call("a@x.com")).toBe(200)
  jest.useRealTimers()
})
