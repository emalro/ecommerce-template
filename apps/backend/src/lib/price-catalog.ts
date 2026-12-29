import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CatalogProduct } from "./bulk-price"

// shortcut: hasta 5000 productos en memoria; paginar si una tienda los supera.
export async function priceCatalog(container: MedusaContainer): Promise<CatalogProduct[]> {
  const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "product",
    fields: [
      "id",
      "title",
      "collection.id",
      "collection.title",
      "categories.id",
      "categories.name",
      "variants.id",
      "variants.title",
      "variants.price_set.id",
      "variants.price_set.prices.id",
      "variants.price_set.prices.amount",
      "variants.price_set.prices.currency_code",
      "variants.price_set.prices.price_list_id",
    ],
    pagination: { take: 5000 },
  })
  return data as unknown as CatalogProduct[]
}
