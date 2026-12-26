import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { sendShippedEmail } from "../lib/send-email"

export default async function shipmentEmail({
  event,
  container,
}: SubscriberArgs<{ id: string; no_notification?: boolean }>) {
  if (!event.data.no_notification) {
    await sendShippedEmail(container, event.data.id)
  }
}

export const config: SubscriberConfig = { event: "shipment.created" }
