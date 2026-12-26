import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { verifyClaim } from "../../../lib/claim-token"

// Acepta un enlace de vinculación. No pide sesión: la prueba es haber recibido el correo.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { order_id, token } = (req.body ?? {}) as { order_id?: unknown; token?: unknown }
  const { jwtSecret } = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
    .projectConfig.http
  const customerId =
    typeof order_id === "string" && typeof token === "string"
      ? verifyClaim(order_id, token, jwtSecret as string)
      : null

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [order] = customerId
    ? (
        await query.graph({
          entity: "order",
          fields: ["id", "email", "customer.has_account"],
          filters: { id: order_id as string },
        })
      ).data
    : []
  const [customer] = customerId
    ? (
        await query.graph({
          entity: "customer",
          fields: ["id", "email", "has_account"],
          filters: { id: customerId },
        })
      ).data
    : []

  if (
    !order ||
    !customer?.has_account ||
    order.customer?.has_account ||
    order.email?.toLowerCase() !== customer.email?.toLowerCase()
  ) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "El enlace venció, no es válido o el pedido ya está en una cuenta."
    )
  }

  await req.scope.resolve(Modules.ORDER).updateOrders(order.id, { customer_id: customer.id })
  res.json({ success: true })
}
