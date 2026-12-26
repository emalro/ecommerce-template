import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { transferEmail } from "../lib/emails"
import { getStoreSettings } from "../lib/store-settings"

export default async function orderTransferEmail({
  event,
  container,
}: SubscriberArgs<{ id: string; order_change_id: string }>) {
  const change = await container
    .resolve(Modules.ORDER)
    .retrieveOrderChange(event.data.order_change_id, { relations: ["actions"] })
  const details = change.actions.find((a) => a.details?.token)?.details as
    | { token: string; original_email?: string }
    | undefined
  if (!details?.original_email) {
    return
  }

  const {
    data: [order],
  } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "order",
    fields: ["display_id"],
    filters: { id: event.data.id },
  })
  const base = process.env.STOREFRONT_URL || "http://localhost:8000"
  const link = `${base}/ar/order/${event.data.id}/transfer/${details.token}`

  // Sin SMTP no sale ningún email: en desarrollo el enlace queda en el log.
  if (!process.env.SMTP_URL && process.env.NODE_ENV !== "production") {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .info(`Enlace para vincular el pedido #${order.display_id}: ${link}`)
  }

  const store = await getStoreSettings(container)
  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: details.original_email,
    channel: "email",
    template: "order-transfer",
    content: transferEmail(store.name, order.display_id!, link),
  })
}

export const config: SubscriberConfig = { event: "order.transfer_requested" }
