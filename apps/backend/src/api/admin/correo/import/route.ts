import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { importShipment } from "../../../../lib/correo/client"
import { correoOrders, shipmentFor } from "../../../../lib/correo/orders"
import { ordersToReview } from "../../../../lib/order-risk"

// Evita cargar dos veces el mismo pedido si se aprieta el botón de nuevo mientras sale.
const sending = new Set<string>()

export async function POST(req: MedusaRequest<{ order_ids: string[] }>, res: MedusaResponse) {
  const orders = await correoOrders(req.scope, req.validatedBody.order_ids)
  const orderService = req.scope.resolve(Modules.ORDER)
  const results: { display_id: number; error: string | null }[] = []
  const flagged = new Set((await ordersToReview(req.scope)).map((o) => o.id))

  for (const order of orders) {
    if (order.metadata?.micorreo_sent_at || sending.has(order.id)) continue
    if (flagged.has(order.id)) {
      results.push({ display_id: order.display_id, error: "Espera revisión en Pedidos > Para revisar" })
      continue
    }
    sending.add(order.id)
    try {
      try {
        await importShipment(await shipmentFor(order))
      } catch (error) {
        // ya estaba cargada en MiCorreo: solo falta anotarlo
        if (!/ya fue importada/i.test((error as Error).message)) throw error
      }
      await orderService.updateOrders(order.id, {
        metadata: { ...order.metadata, micorreo_sent_at: new Date().toISOString() },
      })
      results.push({ display_id: order.display_id, error: null })
    } catch (error) {
      results.push({ display_id: order.display_id, error: (error as Error).message })
    } finally {
      sending.delete(order.id)
    }
  }

  res.json({ results })
}
