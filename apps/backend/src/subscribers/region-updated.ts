import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { syncFreeShipping } from "../lib/free-shipping"

export default async function regionUpdated({ container }: SubscriberArgs) {
  await syncFreeShipping(container)
}

export const config: SubscriberConfig = { event: "region.updated" }
