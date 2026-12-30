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
    fields: [
      "id",
      "name",
      "fulfillment_providers.id",
      "fulfillment_sets.id",
      "fulfillment_sets.type",
      "fulfillment_sets.service_zones.id",
      "fulfillment_sets.service_zones.shipping_options.id",
    ],
  })
  // La tienda muestra solo lo de su depósito: el mismo que ya tiene los envíos.
  const location = locations.find((l: any) => l.fulfillment_sets?.some((s: any) => s?.type === "shipping")) as any
  const { data: profiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  if (!location || !profiles[0]) {
    throw new Error("No hay un depósito con envíos: corré primero las migraciones")
  }

  if (!location.fulfillment_providers?.some((p: any) => p?.id === "manual_manual")) {
    await link.create({
      [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
      [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
    })
  }

  // Una corrida anterior pudo dejarlo en otro depósito o sin la opción de envío: se completa.
  const owner = locations.find((l: any) => l.fulfillment_sets?.some((s: any) => s?.type === "pickup")) as any
  let set = owner?.fulfillment_sets.find((s: any) => s?.type === "pickup")
  if (!set) {
    set = await container.resolve(Modules.FULFILLMENT).createFulfillmentSets({
      name: "Retiro en el local",
      type: "pickup",
      service_zones: [{ name: "Retiro en Argentina", geo_zones: [{ country_code: "ar", type: "country" }] }],
    })
  }
  if (owner?.id !== location.id) {
    const at = (id: string) => ({
      [Modules.STOCK_LOCATION]: { stock_location_id: id },
      [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
    })
    if (owner) await link.dismiss(at(owner.id))
    await link.create(at(location.id))
  }

  const zone = set.service_zones[0]
  if (zone.shipping_options?.length) {
    logger.info(`Listo: el retiro en el local está en "${location.name}".`)
    return
  }
  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Retiro en el local",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: zone.id,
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
  logger.info(`Listo: retiro en el local creado en "${location.name}".`)
}
