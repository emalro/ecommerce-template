import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { shippedEmail } from "./emails"
import { getStoreSettings } from "./store-settings"

/** Sin SMTP no sale ningún email: en desarrollo el enlace queda en el log. */
export function logDevLink(container: MedusaContainer, label: string, link: string) {
  if (!process.env.SMTP_URL && process.env.NODE_ENV !== "production") {
    container.resolve(ContainerRegistrationKeys.LOGGER).info(`${label}: ${link}`)
  }
}

export async function sendShippedEmail(container: MedusaContainer, fulfillmentId: string) {
  const {
    data: [fulfillment],
  } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "fulfillment",
    fields: ["labels.*", "order.display_id", "order.email"],
    filters: { id: fulfillmentId },
  })
  const order = fulfillment?.order
  if (!order?.email) {
    return
  }

  const store = await getStoreSettings(container)
  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: order.email,
    channel: "email",
    template: "order-shipped",
    content: shippedEmail(store.name, order.display_id!, (fulfillment.labels ?? []) as never),
  })
}
