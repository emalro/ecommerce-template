import { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { Modules } from "@medusajs/framework/utils"
import { withdrawalNotice, withdrawalReceipt } from "../lib/emails"
import { getStoreSettings } from "../lib/store-settings"
import { WITHDRAWAL_MODULE } from "../modules/withdrawal"
import WithdrawalModuleService from "../modules/withdrawal/service"

export default async function withdrawalEmail({
  event,
  container,
}: SubscriberArgs<{ id: string }>) {
  const service: WithdrawalModuleService = container.resolve(WITHDRAWAL_MODULE)
  const request = await service.retrieveWithdrawalRequest(event.data.id)
  const store = await getStoreSettings(container)
  const notifications = container.resolve(Modules.NOTIFICATION)

  await notifications.createNotifications({
    to: request.email,
    channel: "email",
    template: "withdrawal-receipt",
    content: withdrawalReceipt(store.name, request.code),
  })
  if (store.email) {
    await notifications.createNotifications({
      to: store.email,
      channel: "email",
      template: "withdrawal-notice",
      content: withdrawalNotice(request),
    })
  }
}

export const config: SubscriberConfig = { event: "withdrawal.created" }
