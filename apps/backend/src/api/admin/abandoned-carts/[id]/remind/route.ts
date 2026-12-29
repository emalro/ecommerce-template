import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { listAbandonedCarts } from "../../../../../lib/abandoned-carts"
import { abandonedCartEmail } from "../../../../../lib/emails"
import { getStoreSettings } from "../../../../../lib/store-settings"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const cart = (await listAbandonedCarts(req.scope)).find((c) => c.id === req.params.id)
  if (!cart || cart.reminder_sent_at) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      cart ? "Ese carrito ya recibió su recordatorio" : "Ese carrito ya no está abandonado"
    )
  }

  // El enlace arma un carrito nuevo: no expone el original, que puede tener datos personales.
  const base = process.env.STOREFRONT_URL || "http://localhost:8000"
  const link = `${base}/buy/${cart.items.map((i) => `${i.variant_id}:${i.quantity}`).join(",")}`
  const store = await getStoreSettings(req.scope)

  // La clave evita que dos clics simultáneos manden dos correos.
  await req.scope.resolve(Modules.NOTIFICATION).createNotifications({
    to: cart.email,
    channel: "email",
    template: "abandoned-cart",
    idempotency_key: `abandoned-cart-${cart.id}`,
    content: abandonedCartEmail({ ...cart, storeName: store.name, contactEmail: store.email, link }),
  })

  const carts = req.scope.resolve(Modules.CART)
  const { metadata } = await carts.retrieveCart(cart.id, { select: ["id", "metadata"] })
  const reminder_sent_at = new Date().toISOString()
  await carts.updateCarts(cart.id, { metadata: { ...metadata, reminder_sent_at } })

  res.json({ reminder_sent_at })
}
