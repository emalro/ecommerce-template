import { model } from "@medusajs/framework/utils"

// Tiene DNI y firma: el archivo va en la base y no en el almacenamiento de fotos, que es público.
// shortcut: base64 en Postgres; pasar a un bucket privado si el volumen pesa en los backups.
export const DeliveryProof = model.define("delivery_proof", {
  id: model.id().primaryKey(),
  order_id: model.text().index(),
  kind: model.enum(["receipt", "slip", "screenshot"]),
  filename: model.text(),
  mime_type: model.text(),
  content: model.text(),
})
