import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  batchVariantImagesWorkflow,
  updateProductVariantsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import { slug } from "./demo-catalog-data"

// Productos de la carga inicial: traen una sola foto, de un color que no venden.
const SEED: Record<string, string> = {
  "remera-basica": "remera",
  "buzo-canguro": "buzo",
  "pantalon-jogger": "pantalon",
  "gorra-clasica": "gorra",
}

/**
 * Asigna a cada variante la foto de su color (demo-<prenda>-<color>.png).
 * Solo toca variantes sin foto propia, para no pisar lo cargado desde el panel.
 */
export const assignColorImages = async (container: ExecArgs["container"]) => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fields = [
    "id",
    "handle",
    "thumbnail",
    "images.id",
    "images.url",
    "variants.id",
    "variants.thumbnail",
    "variants.options.value",
    "variants.options.option.title",
  ]
  const load = async () => (await query.graph({ entity: "product", fields })).data as any[]
  const url = `${process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"}/static`
  const colorOf = (variant: any): string | undefined =>
    variant.options?.find((o: any) => o.option?.title === "Color")?.value

  for (const product of await load()) {
    const kind = SEED[product.handle]
    if (!kind || !product.thumbnail?.endsWith(`/${kind}.png`) || product.images.length > 1) continue
    const colors = [...new Set<string>(product.variants.map(colorOf).filter(Boolean))]
    const images = colors.map((c) => ({ url: `${url}/demo-${kind}-${slug(c)}.png` }))
    await updateProductsWorkflow(container).run({
      input: { selector: { id: product.id }, update: { images, thumbnail: images[0].url } },
    })
  }

  let count = 0
  for (const product of await load()) {
    for (const variant of product.variants) {
      const color = colorOf(variant)
      const image =
        color &&
        product.images.find(
          (i: any) => i.url.includes("/demo-") && i.url.endsWith(`-${slug(color)}.png`)
        )
      if (!image || variant.thumbnail) continue
      await batchVariantImagesWorkflow(container).run({
        input: { variant_id: variant.id, add: [image.id] },
      })
      // La miniatura de la variante es la que muestra el carrito.
      await updateProductVariantsWorkflow(container).run({
        input: { selector: { id: variant.id }, update: { thumbnail: image.url } },
      })
      count++
    }
  }
  return count
}
