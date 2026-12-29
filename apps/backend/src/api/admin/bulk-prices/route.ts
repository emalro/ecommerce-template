import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { planChange, planToken, PriceItem, variationByCategory } from "../../../lib/bulk-price"
import { priceCatalog } from "../../../lib/price-catalog"
import { PRICE_CHANGE_MODULE } from "../../../modules/price-change"
import PriceChangeModuleService from "../../../modules/price-change/service"
import { applyPriceChangeWorkflow, toWrites } from "../../../workflows/change-prices"

export type BulkPriceBody = {
  category_id?: string | null
  collection_id?: string | null
  percent: number
  round: boolean
  token?: string
}

async function filters(req: AuthenticatedMedusaRequest<any>) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: categories }, { data: collections }] = await Promise.all([
    query.graph({ entity: "product_category", fields: ["id", "name", "parent_category_id"] }),
    query.graph({ entity: "product_collection", fields: ["id", "title", "handle"] }),
  ])
  // "Destacados" es una colección de la portada, no una marca.
  return { categories, brands: collections.filter((c) => c.handle !== "destacados") }
}

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service: PriceChangeModuleService = req.scope.resolve(PRICE_CHANGE_MODULE)
  const since = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
  const [changes, recent, options] = await Promise.all([
    // shortcut: se muestran los últimos 20; paginar si hace falta revisar más atrás.
    service.listPriceChanges({}, { take: 20, order: { created_at: "DESC" } }),
    service.listPriceChanges({ created_at: { $gte: since }, undone_at: null }, { take: 500 }),
    filters(req),
  ])
  res.json({ ...options, changes, variation: variationByCategory(recent as unknown as { items: PriceItem[] }[]) })
}

/** Sin token devuelve la vista previa; con el token de esa vista previa, la aplica. */
export async function POST(req: AuthenticatedMedusaRequest<BulkPriceBody>, res: MedusaResponse) {
  const body = req.validatedBody
  const { categories, brands } = await filters(req)
  const category = categories.find((c) => c.id === body.category_id)
  const brand = brands.find((c) => c.id === body.collection_id)
  // Un filtro que ya no existe no puede terminar cambiando toda la tienda.
  if ((body.category_id && !category) || (body.collection_id && !brand)) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "Esa categoría o marca ya no existe")
  }

  await req.scope.resolve(Modules.LOCKING).execute("bulk-prices", async () => {
    const items = planChange(await priceCatalog(req.scope), {
      categoryIds: category
        ? categories.filter((c) => c.id === category.id || c.parent_category_id === category.id).map((c) => c.id)
        : undefined,
      collectionId: brand?.id,
      percent: body.percent,
      round: body.round,
    })
    const token = planToken(items)
    if (!body.token) {
      res.json({ items, token })
      return
    }
    if (body.token !== token || !items.length) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Los precios cambiaron. Mirá de nuevo cómo quedan.")
    }
    const user = await req.scope.resolve(Modules.USER).retrieveUser(req.auth_context.actor_id)
    await applyPriceChangeWorkflow(req.scope).run({
      input: {
        record: {
          percent: body.percent,
          category_name: category?.name ?? null,
          brand_name: brand?.title ?? null,
          user_email: user.email,
          items: items as unknown as Record<string, unknown>,
        },
        writes: toWrites(items, (i) => i.after),
      },
    })
    res.json({ applied: items.length })
  })
}
