import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { requestOrderTransferWorkflow } from "@medusajs/medusa/core-flows"

// Pide vincular las compras de invitado con el email de la cuenta. Nada se mueve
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

  let sent = 0
  for (const order of orders) {
    const changes = await req.scope.resolve(Modules.ORDER).listOrderChanges(
      { order_id: order.id, status: ["pending", "requested"] },
      { relations: ["actions"] }
    )
    const pending = changes.find((c) => c.change_type === "transfer")
    if (!pending) {
      await requestOrderTransferWorkflow(req.scope).run({
        input: { order_id: order.id, customer_id: customerId, logged_in_user: customerId },
      })
    } else if (pending.actions.some((a) => a.reference_id === customerId)) {
      // ya estaba pedido: se reenvía el enlace
      await req.scope.resolve(Modules.EVENT_BUS).emit({
        name: "order.transfer_requested",
        data: { id: order.id, order_change_id: pending.id },
      })
    } else {
      continue
    }
    sent++
  }

  res.json({ sent })
}
