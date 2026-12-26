import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// La API de pedidos de la tienda no devuelve las etiquetas de envío. Igual que ella,
// se accede conociendo el ID del pedido; solo se entrega número y enlace.
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const {
    data: [order],
  } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order",
    fields: ["fulfillments.canceled_at", "fulfillments.labels.*"],
    filters: { id: req.params.id },
  })

  const tracking = (order?.fulfillments ?? [])
    .filter((f) => f && !f.canceled_at)
    .flatMap((f) => f!.labels ?? [])
    .map((l) => ({ number: l!.tracking_number, url: l!.tracking_url }))
    .filter((t) => t.number)

  res.json({ tracking })
}
