import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { Modules } from "@medusajs/framework/utils"
import { passwordResetEmail } from "../lib/emails"
import { logDevLink } from "../lib/send-email"
import { getStoreSettings } from "../lib/store-settings"

// Sirve para compradores (tienda) y para usuarios del panel.
export default async function passwordResetSubscriber({
  event: { data },
  container,
}: SubscriberArgs<{ entity_id: string; actor_type: string; token: string }>) {
  const token = encodeURIComponent(data.token)
  const link =
    data.actor_type === "customer"
      ? `${process.env.STOREFRONT_URL || "http://localhost:8000"}/ar/reset-password?token=${token}`
      : `${process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"}/app/reset-password?token=${token}`
  logDevLink(container, "Enlace para cambiar la contraseña", link)

  const store = await getStoreSettings(container)
  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: data.entity_id,
    channel: "email",
    template: "password-reset",
    content: passwordResetEmail(store.name, link),
  })
}

export const config: SubscriberConfig = { event: "auth.password_reset" }
