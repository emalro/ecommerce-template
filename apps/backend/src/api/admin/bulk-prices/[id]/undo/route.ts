import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { PriceItem } from "../../../../../lib/bulk-price"
import { priceCatalog } from "../../../../../lib/price-catalog"
import { PRICE_CHANGE_MODULE } from "../../../../../modules/price-change"
import PriceChangeModuleService from "../../../../../modules/price-change/service"
import { toWrites, undoPriceChangeWorkflow } from "../../../../../workflows/change-prices"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  const service: PriceChangeModuleService = req.scope.resolve(PRICE_CHANGE_MODULE)

  await req.scope.resolve(Modules.LOCKING).execute("bulk-prices", async () => {
    const [last] = await service.listPriceChanges({}, { take: 1, order: { created_at: "DESC" } })
    if (!last || last.id !== req.params.id || last.undone_at) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Solo se puede deshacer el último cambio")
    }
    // Solo vuelven atrás los precios que siguen como los dejó este cambio.
    const current = new Map(
      (await priceCatalog(req.scope))
        .flatMap((p) => p.variants ?? [])
        .flatMap((v) => v.price_set?.prices ?? [])
        .flatMap((p) => (p ? [[p.id, Number(p.amount)] as const] : []))
    )
    const items = last.items as unknown as PriceItem[]
    const same = items.filter((i) => current.get(i.price_id) === i.after)
    await undoPriceChangeWorkflow(req.scope).run({
      input: { id: last.id, writes: toWrites(same, (i) => i.before) },
    })
    res.json({ restored: same.length, skipped: items.length - same.length })
  })
}
