import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { setupSteps } from "../../../lib/setup"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: regions }, { data: products }] = await Promise.all([
    query.graph({ entity: "region", fields: ["metadata", "countries.iso_2"] }),
    query.graph({ entity: "product", fields: ["thumbnail"], filters: { status: "published" } }),
  ])
  const region = regions.find((r) => r.countries?.some((c) => c?.iso_2 === "ar"))

  res.json({
    steps: setupSteps(region?.metadata ?? {}, process.env, products.map((p) => p.thumbnail)),
  })
}
