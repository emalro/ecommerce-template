import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { updateFulfillmentWorkflow } from "@medusajs/medusa/core-flows"

export type TrackingBody = { fulfillment_id: string; tracking_number: string }

// Carga o corrige el número de seguimiento de un envío ya hecho.
export async function POST(req: MedusaRequest<TrackingBody>, res: MedusaResponse) {
  const { fulfillment_id, tracking_number } = req.validatedBody
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [order],
  } = await query.graph({
    entity: "order",
    fields: ["fulfillments.id", "fulfillments.labels.*"],
    filters: { id: req.params.id },
  })
  const fulfillment = order?.fulfillments?.find((f) => f?.id === fulfillment_id)
  if (!fulfillment) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "El envío no es de este pedido")
  }

  // Los que no se mandan se borran: se conservan todos y se cambia solo el primero.
  const [first, ...rest] = fulfillment.labels ?? []
  await updateFulfillmentWorkflow(req.scope).run({
    input: {
      id: fulfillment_id,
      labels: [
        first
          ? {
              id: first.id,
              tracking_number,
              tracking_url: first.tracking_url,
              label_url: first.label_url,
            }
          : { tracking_number, tracking_url: "#", label_url: "#" },
        ...rest.map((l) => ({ id: l!.id })),
      ],
      // el tipo del workflow no declara labels, pero los pasa al módulo
    } as never,
  })

  res.json({ tracking_number })
}
