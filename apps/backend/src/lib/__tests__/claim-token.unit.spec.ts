/// <reference types="jest" />
import { signClaim, verifyClaim } from "../claim-token"

test("el enlace solo vale para su pedido, su cliente y antes de vencer", () => {
  const token = signClaim("order_1", "cus_1", "s", 1000)
  expect(verifyClaim("order_1", token, "s", 500)).toBe("cus_1")
  expect(verifyClaim("order_2", token, "s", 500)).toBeNull()
  expect(verifyClaim("order_1", token.replace("cus_1", "cus_2"), "s", 500)).toBeNull()
  expect(verifyClaim("order_1", token, "otro", 500)).toBeNull()
  expect(verifyClaim("order_1", token, "s", 1001)).toBeNull()
  expect(verifyClaim("order_1", "basura", "s", 500)).toBeNull()
})
