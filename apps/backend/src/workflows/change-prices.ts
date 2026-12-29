import { Modules } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { PriceItem } from "../lib/bulk-price"
import { PRICE_CHANGE_MODULE } from "../modules/price-change"
import PriceChangeModuleService from "../modules/price-change/service"

type Write = { price_set_id: string; price_id: string; product_id: string; amount: number }

const recordStep = createStep(
  "record-price-change",
  async (input: Record<string, unknown>, { container }) => {
    const service: PriceChangeModuleService = container.resolve(PRICE_CHANGE_MODULE)
    const change = await service.createPriceChanges(input as any)
    return new StepResponse(change.id, change.id)
  },
  async (id, { container }) => {
    if (id) await container.resolve<PriceChangeModuleService>(PRICE_CHANGE_MODULE).deletePriceChanges(id)
  }
)

// Una sola escritura para todos: o cambian todos los precios o ninguno.
const writeStep = createStep("write-base-prices", async (writes: Write[], { container }) => {
  const pricing = container.resolve(Modules.PRICING)
  const amounts = new Map(writes.map((w) => [w.price_id, w.amount]))
  const sets = await pricing.listPriceSets(
    { id: [...new Set(writes.map((w) => w.price_set_id))] },
    { relations: ["prices", "prices.price_rules"], take: null }
  )
  // Medusa borra los precios normales y las reglas que no se le manden: van todos.
  await pricing.upsertPriceSets(
    sets.map((set: any) => ({
      id: set.id,
      prices: set.prices
        .filter((p: any) => !p.price_list_id)
        .map((p: any) => ({
          id: p.id,
          currency_code: p.currency_code,
          amount: amounts.get(p.id) ?? Number(p.amount),
          min_quantity: p.min_quantity,
          max_quantity: p.max_quantity,
          rules: Object.fromEntries(
            (p.price_rules ?? []).map((r: any) => [
              r.attribute,
              !r.operator || r.operator === "eq" ? r.value : [{ operator: r.operator, value: Number(r.value) }],
            ])
          ),
        })),
    }))
  )
  // Para que la búsqueda vuelva a leer los productos.
  await container.resolve(Modules.EVENT_BUS).emit(
    [...new Set(writes.map((w) => w.product_id))].map((id) => ({ name: "product.updated", data: { id } }))
  )
  return new StepResponse(writes.length)
})

export const applyPriceChangeWorkflow = createWorkflow(
  "apply-price-change",
  (input: { record: Record<string, unknown>; writes: Write[] }) => {
    const id = recordStep(input.record)
    writeStep(input.writes)
    return new WorkflowResponse(id)
  }
)

const markUndoneStep = createStep("mark-price-change-undone", async (id: string, { container }) => {
  const service: PriceChangeModuleService = container.resolve(PRICE_CHANGE_MODULE)
  await service.updatePriceChanges({ id, undone_at: new Date() })
  return new StepResponse(id)
})

export const undoPriceChangeWorkflow = createWorkflow(
  "undo-price-change",
  (input: { id: string; writes: Write[] }) => {
    writeStep(input.writes)
    markUndoneStep(input.id)
    return new WorkflowResponse(input.id)
  }
)

export const toWrites = (items: PriceItem[], amount: (item: PriceItem) => number): Write[] =>
  items.map((i) => ({
    price_set_id: i.price_set_id,
    price_id: i.price_id,
    product_id: i.product_id,
    amount: amount(i),
  }))
