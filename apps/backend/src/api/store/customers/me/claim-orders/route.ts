import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { signClaim } from "../../../../../lib/claim-token"
import { transferEmail } from "../../../../../lib/emails"
import { getStoreSettings } from "../../../../../lib/store-settings"

// Manda el enlace para vincular las compras de invitado con el email de la cuenta. Nada se mueve
// hasta que alguien lo acepta desde el enlace que llega a ese correo.
// shortcut: sin límite de reenvíos; sumar uno antes de publicar si aparece abuso.
export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const customerId = req.auth_context.actor_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [customer],
  } = await query.graph({
    entity: "customer",
    fields: ["email"],
    filters: { id: customerId },
  })

  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "status", "is_draft_order", "customer_id", "customer.has_account"],
    // sin distinguir mayúsculas; % y _ escapados para que no actúen como comodines
    filters: { email: { $ilike: customer.email!.replace(/[\\%_]/g, "\\$&") } },
  })
  const orders = data.filter(
    (o) =>
      o.customer_id !== customerId &&
      !o.customer?.has_account &&
      !o.is_draft_order &&
      o.status !== "canceled"
  )

  const { jwtSecret } = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
    .projectConfig.http
  const base = process.env.STOREFRONT_URL || "http://localhost:8000"
  const store = await getStoreSettings(req.scope)
  const full = orders.length
    ? (
        await query.graph({
          entity: "order",
          fields: ["id", "display_id"],
          filters: { id: orders.map((o) => o.id) },
        })
      ).data
    : []

  for (const order of full) {
    const link = `${base}/ar/order/${order.id}/claim/${signClaim(order.id, customerId, jwtSecret as string)}`
    // Sin SMTP no sale ningún email: en desarrollo el enlace queda en el log.
    if (!process.env.SMTP_URL && process.env.NODE_ENV !== "production") {
      req.scope
        .resolve(ContainerRegistrationKeys.LOGGER)
        .info(`Enlace para vincular el pedido #${order.display_id}: ${link}`)
    }
    await req.scope.resolve(Modules.NOTIFICATION).createNotifications({
      to: customer.email!,
      channel: "email",
      template: "order-claim",
      content: transferEmail(store.name, order.display_id!, link),
    })
  }

  res.json({ sent: full.length })
}
