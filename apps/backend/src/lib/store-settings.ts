import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Mismos datos que usa la tienda: Settings > Regions > Argentina > Metadata.
export async function getStoreSettings(container: MedusaContainer) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "region",
    fields: ["metadata", "countries.iso_2"],
  })
  const metadata =
    data.find((r) => r.countries?.some((c) => c?.iso_2 === "ar"))?.metadata ?? {}
  const text = (key: string) => String(metadata[key] ?? "").trim()

  return {
    name: text("store_name") || "Mi tienda",
    email: text("contact_email"),
    transfer: {
      alias: text("transfer_alias"),
      cbu: text("transfer_cbu"),
      holder: text("transfer_holder"),
    },
  }
}
