import { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createPromotionsWorkflow, deletePromotionsWorkflow } from "@medusajs/medusa/core-flows"

export const FREE_SHIPPING_CODE = "ENVIO-GRATIS"

/** Deja la promoción automática de envío gratis igual a lo cargado en Apariencia y ventas. */
export async function syncFreeShipping(container: MedusaContainer) {
  const regions = await container
    .resolve(Modules.REGION)
    .listRegions({}, { relations: ["countries"] })
  const region = regions.find((r) => r.countries?.some((c) => c.iso_2 === "ar"))
  const from = Number(region?.metadata?.free_shipping_from)

  const existing = await container
    .resolve(Modules.PROMOTION)
    .listPromotions({ code: [FREE_SHIPPING_CODE] })
  if (existing.length) {
    await deletePromotionsWorkflow(container).run({ input: { ids: existing.map((p) => p.id) } })
  }
  if (!(from > 0)) return

  await createPromotionsWorkflow(container).run({
    input: {
      promotionsData: [
        {
          code: FREE_SHIPPING_CODE,
          type: "standard",
          status: "active",
          is_automatic: true,
          application_method: {
            type: "percentage",
            value: 100,
            target_type: "shipping_methods",
            allocation: "across",
          },
          rules: [{ attribute: "item_total", operator: "gte", values: [String(from)] }],
        },
      ],
    },
  })
}
