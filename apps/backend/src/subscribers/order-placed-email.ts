import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { isCash } from "../lib/cash"
import { orderEmail } from "../lib/emails"
import { getStoreSettings } from "../lib/store-settings"

export default async function orderPlacedEmail({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [order],
  } = await query.graph({
    entity: "order",
    fields: [
      "display_id",
      "email",
      "currency_code",
      "total",
      "items.*",
      "payment_collections.payments.provider_id",
    ],
    filters: { id: event.data.id },
  })
  if (!order?.email) {
    return
  }

  const store = await getStoreSettings(container)
  const byTransfer = order.payment_collections?.[0]?.payments?.[0]?.provider_id?.startsWith(
    "pp_system_default"
  )

  await container.resolve(Modules.NOTIFICATION).createNotifications({
    to: order.email,
    channel: "email",
    template: "order-placed",
    content: orderEmail({
      storeName: store.name,
      displayId: order.display_id!,
      currency: order.currency_code,
      total: Number(order.total),
      items: (order.items ?? []).map((item) => ({
        title: item!.product_title || item!.title,
        variant: item!.variant_title,
        quantity: Number(item!.quantity),
      })),
      transfer: byTransfer ? store.transfer : undefined,
      cash: isCash(order.payment_collections?.[0]?.payments?.[0]?.provider_id),
      contactEmail: store.email,
    }),
  })
}

export const config: SubscriberConfig = { event: "order.placed" }
