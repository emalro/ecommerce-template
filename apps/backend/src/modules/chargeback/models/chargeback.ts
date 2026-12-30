import { model } from "@medusajs/framework/utils"

export const Chargeback = model.define("chargeback", {
  id: model.id().primaryKey(),
  order_id: model.text().index(),
  case_number: model.text().unique(),
  reason: model.enum(["not_received", "unrecognized", "not_as_described", "other"]),
  amount: model.float(),
  due_at: model.dateTime(),
  result: model.enum(["open", "submitted", "won", "lost", "discarded"]).default("open"),
  created_by: model.text(),
})
