import { model } from "@medusajs/framework/utils"

// Campaña de la tienda (portada o listados). No confundir con las campañas de Promociones de Medusa.
export const StoreCampaign = model.define("store_campaign", {
  id: model.id().primaryKey(),
  title: model.text(),
  text: model.text().nullable(),
  // Vacío: el texto del botón de los ajustes de la tienda.
  button_text: model.text().nullable(),
  image: model.text().nullable(),
  // Sin foto para celular se usa la de escritorio.
  image_mobile: model.text().nullable(),
  category_id: model.text().nullable(),
  link: model.text().nullable(),
  starts_at: model.dateTime().nullable(),
  ends_at: model.dateTime().nullable(),
  paused: model.boolean().default(false),
  show_countdown: model.boolean().default(true),
  price_list_id: model.text().nullable(),
  // "carousel" (portada) o "listing" (tarjeta entre los productos).
  placement: model.text().default("carousel"),
  // Solo en listados: con producto, la tarjeta es ese producto marcado como destacado.
  product_id: model.text().nullable(),
  image_only: model.boolean().default(false),
})
