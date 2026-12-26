import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createShippingOptionsWorkflow } from "@medusajs/medusa/core-flows"

const PROVIDER = "correo-argentino_correo"

// Crea los envíos por Correo: npx medusa exec ./src/scripts/setup-correo.ts (se puede repetir).
export default async function setupCorreo({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  if (!process.env.MICORREO_USER) {
    throw new Error("Falta MICORREO_USER en el .env")
  }

  const { data: existing } = await query.graph({
    entity: "shipping_option",
    fields: ["id"],
    filters: { provider_id: PROVIDER },
  })
  if (existing.length) {
    logger.info("Los envíos por Correo ya estaban creados.")
    return
  }

  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "fulfillment_sets.type", "fulfillment_sets.service_zones.id"],
  })
  const location = locations.find((l) => l.fulfillment_sets?.some((s) => s?.type === "shipping"))
  const zone = location?.fulfillment_sets?.find((s) => s?.type === "shipping")?.service_zones?.[0]
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  if (!location || !zone) {
    throw new Error("No hay un depósito con zona de envío")
  }

  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: PROVIDER },
  })

  await createShippingOptionsWorkflow(container).run({
    input: [
      { id: "correo-domicilio", name: "Correo Argentino a domicilio" },
      { id: "correo-sucursal", name: "Correo Argentino a sucursal" },
    ].map(({ id, name }) => ({
      name,
      price_type: "calculated" as const,
      provider_id: PROVIDER,
      data: { id },
      service_zone_id: zone.id,
      shipping_profile_id: profiles[0].id,
      type: { label: name, description: "Llega en 2 a 5 días hábiles.", code: id },
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
        { attribute: "is_return", value: "false", operator: "eq" as const },
      ],
    })),
  })
  logger.info("Listo: envíos por Correo Argentino creados.")
}
