import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createShippingOptionsWorkflow, updateRegionsWorkflow } from "@medusajs/medusa/core-flows"
import { CASH_PROVIDER } from "../lib/cash"

// Alta de "Retiro en el local": npx medusa exec ./src/scripts/setup-pickup.ts (se puede repetir).
// La dirección que ve el comprador es la del depósito: Ajustes > Ubicaciones.
export default async function setupPickup({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)

  const { data: regions } = await query.graph({
    entity: "region",
    fields: ["id", "countries.iso_2", "payment_providers.id"],
  })
  const region = regions.find((r: any) => r.countries?.some((c: any) => c.iso_2 === "ar")) as any
  const providers: string[] = (region?.payment_providers ?? []).map((p: any) => p.id)
  if (region && !providers.includes(CASH_PROVIDER)) {
    await updateRegionsWorkflow(container).run({
      input: { selector: { id: region.id }, update: { payment_providers: [...providers, CASH_PROVIDER] } },
    })
    logger.info("Listo: efectivo habilitado para retiro en el local.")
  }

  const { data: locations } = await query.graph({
    entity: "stock_location",
    fields: ["id", "fulfillment_sets.type"],
  })
  if (locations.some((l) => l.fulfillment_sets?.some((s) => s?.type === "pickup"))) {
    logger.info("El retiro en el local ya estaba creado.")
    return
  }
  const location = locations[0]
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  if (!location || !profiles[0]) {
    throw new Error("No hay un depósito: corré primero las migraciones")
  }

  const set = await container.resolve(Modules.FULFILLMENT).createFulfillmentSets({
    name: "Retiro en el local",
    type: "pickup",
    service_zones: [{ name: "Retiro en Argentina", geo_zones: [{ country_code: "ar", type: "country" }] }],
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
  })
  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Retiro en el local",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: set.service_zones[0].id,
        shipping_profile_id: profiles[0].id,
        type: { label: "Retiro", description: "Sin costo.", code: "pickup" },
        prices: [{ currency_code: "ars", amount: 0 }],
        rules: [
          { attribute: "enabled_in_store", value: "true", operator: "eq" },
          { attribute: "is_return", value: "false", operator: "eq" },
        ],
      },
    ],
  })
  logger.info("Listo: retiro en el local creado.")
}
