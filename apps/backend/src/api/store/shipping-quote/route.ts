import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { CorreoError, quote } from "../../../lib/correo/client"

// Costo de envío de una unidad, para mostrarlo en la página del producto.
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { postal_code, variant_id } = req.validatedBody as {
    postal_code: string
    variant_id: string
  }

  const regions = await req.scope
    .resolve(Modules.REGION)
    .listRegions({}, { relations: ["countries"] })
  const region = regions.find((r) => r.countries?.some((c) => c.iso_2 === "ar"))

  // Sin Correo conectado se informa el costo cargado en Apariencia y ventas.
  if (!process.env.MICORREO_USER) {
    const rate = Number(region?.metadata?.shipping_rate)
    res.json({ home: rate > 0 ? rate : null, branch: null, estimated: true })
    return
  }

  const { data } = await req.scope.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "variant",
    fields: ["weight", "length", "height", "width", "product.weight"],
    filters: { id: variant_id },
  })
  if (!data.length) {
    res.status(404).json({ message: "No existe el producto" })
    return
  }
  const items = [{ quantity: 1, variant: data[0], product: (data[0] as any).product }]

  try {
    const [home, branch] = await Promise.all([
      quote(items, postal_code, "D"),
      quote(items, postal_code, "S"),
    ])
    res.json({ home, branch, estimated: false })
  } catch (error) {
    const status = (error as CorreoError).status
    res
      .status(status && status < 500 ? 422 : 502)
      .json({ message: "No pudimos calcular el envío para ese código postal." })
  }
}
