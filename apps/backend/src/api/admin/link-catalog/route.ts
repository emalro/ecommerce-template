import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, QueryContext } from "@medusajs/framework/utils"
import { linkCatalog } from "../../../lib/link-catalog"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: products }, { data: categories }] = await Promise.all([
    // shortcut: hasta 1000 productos, el mismo límite que filtra la tienda.
    query.graph({
      entity: "product",
      fields: [
        "id",
        "created_at",
        "collection.title",
        "categories.id",
        "variants.options.value",
        "variants.options.option.title",
        "variants.calculated_price.calculated_amount",
        "variants.calculated_price.original_amount",
      ],
      filters: { status: "published" },
      pagination: { take: 1000 },
      context: { variants: { calculated_price: QueryContext({ currency_code: "ars" }) } },
    }),
    query.graph({
      entity: "product_category",
      fields: ["id", "name", "handle", "parent_category_id"],
      filters: { is_active: true, is_internal: false },
    }),
  ])

  res.json({ items: linkCatalog(products, categories) })
}
