import { model } from "@medusajs/framework/utils"

// Decisiones del vendedor y datos para revisar un pedido. Aparte de la metadata, que el comprador puede escribir.
export const OrderReview = model.define("order_review", {
  id: model.id().primaryKey(),
  order_id: model.text().unique(),
  approved_at: model.dateTime().nullable(),
  approved_by: model.text().nullable(),
  disputed_at: model.dateTime().nullable(),
  disputed_by: model.text().nullable(),
  card_holder: model.text().nullable(),
})
