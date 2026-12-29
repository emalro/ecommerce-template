import { model } from "@medusajs/framework/utils"

export const PriceChange = model.define("price_change", {
  id: model.id().primaryKey(),
  percent: model.float(),
  category_name: model.text().nullable(),
  brand_name: model.text().nullable(),
  user_email: model.text(),
  items: model.json(),
  undone_at: model.dateTime().nullable(),
})
