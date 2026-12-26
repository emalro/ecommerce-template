import { model } from "@medusajs/framework/utils"

export const WithdrawalRequest = model.define("withdrawal_request", {
  id: model.id().primaryKey(),
  code: model.text().unique(),
  name: model.text(),
  email: model.text(),
  order_number: model.text(),
  message: model.text().nullable(),
  resolved_at: model.dateTime().nullable(),
})
