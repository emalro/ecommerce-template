import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { postalCode, provinceCode, streetParts } from "./address"
import { parcel } from "./client"

const FIELDS = [
  "id",
  "display_id",
  "created_at",
  "email",
  "status",
  "metadata",
  "item_total",
  "items.*",
  "items.variant.weight",
  "items.variant.length",
  "items.variant.height",
  "items.variant.width",
  "items.product.weight",
  "shipping_address.*",
  "shipping_methods.data",
]

export async function correoOrders(container: MedusaContainer, ids?: string[]) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // shortcut: mira los últimos 200 pedidos; filtrar en la base si una tienda los supera.
  const { data } = await query.graph({
    entity: "order",
    fields: FIELDS,
    filters: ids ? { id: ids } : {},
    pagination: { take: 200, order: { created_at: "DESC" } },
  })
  return (data as any[]).filter(
    (o) =>
      o.status !== "canceled" &&
      o.shipping_methods?.some((m: any) => m?.data?.carrier === "correo-argentino")
  )
}

// Arma el envío de un pedido; los errores son para mostrar al vendedor.
export async function shipmentFor(order: any) {
  const address = order.shipping_address ?? {}
  const method = order.shipping_methods.find((m: any) => m.data?.carrier === "correo-argentino").data
  const atHome = method.delivery_type === "D"
  const street = streetParts(address)
  const province = provinceCode(address.province)
  if (atHome && !street) throw new Error("La dirección no tiene número de calle")
  if (atHome && !province) throw new Error("La provincia no es válida")

  const { weight, height, width, length } = await parcel(order.items)
  return {
    extOrderId: order.id,
    orderNumber: String(order.display_id),
    recipient: {
      name: `${address.first_name ?? ""} ${address.last_name ?? ""}`.trim(),
      cellPhone: String(address.phone ?? "").replace(/\D/g, ""),
      email: order.email,
    },
    shipping: {
      deliveryType: method.delivery_type,
      agency: method.agency_code ?? null,
      productType: "CP",
      address: {
        ...street,
        floor: String(address.metadata?.floor ?? ""),
        apartment: String(address.metadata?.apartment ?? ""),
        city: address.city,
        provinceCode: province,
        postalCode: postalCode(address.postal_code),
      },
      weight,
      height,
      width,
      length,
      declaredValue: Number(order.item_total),
    },
  }
}
