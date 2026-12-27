import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createPriceListsWorkflow, updatePriceListsWorkflow } from "@medusajs/medusa/core-flows"
import { syncFreeShipping } from "../lib/free-shipping"

const TITLE = "Ofertas de demostración"
const TEMP_TITLE = "Ofertas temporales (demostración)"
const OLD_TEMP_TITLE = "Oferta del día (demostración)"
const OFF: Record<string, number> = { "buzo-canguro": 30, "remera-basica": 25, "pantalon-jogger": 20, "gorra-clasica": 15 }

const TEMP_OFF: Record<string, number> = {
  "zapatillas-urbanas": 35,
  "campera-de-jean": 30,
  "billetera-de-cuero": 40,
  "remera-oversize": 25,
  "buzo-liviano": 30,
}

const BANNERS = {
  free_shipping_from: "40000",
  installments_interest_free: "3",
  size_guide: "Talle,Ancho (cm),Largo (cm)\nS,50,66\nM,53,69\nL,56,72\nXL,59,75",
  banner_2_title: "Semana del buzo",
  banner_2_text: "Descuentos en productos seleccionados",
  banner_2_link: "/offers",
  banner_3_title: "Envíos a todo el país",
  banner_3_text: "A domicilio o a sucursal de Correo Argentino",
  banner_3_link: "/shipping",
}

// Carga campañas y ofertas de ejemplo: npx medusa exec ./src/scripts/demo-showcase.ts
export default async function demoShowcase({ container }: Pick<ExecArgs, "container">) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const regions = container.resolve(Modules.REGION)
  const pricing = container.resolve(Modules.PRICING)

  const [region] = (await regions.listRegions({}, { relations: ["countries"] })).filter((r) =>
    r.countries?.some((c) => c.iso_2 === "ar")
  )
  if (region) {
    // Lo que el dueño ya cargó no se pisa.
    await regions.updateRegions(region.id, { metadata: { ...BANNERS, ...region.metadata } })
  }

  await syncFreeShipping(container)

  const existing = await pricing.listPriceLists({}, { take: 100 })
  const endsAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()

  // Crea la lista, o si es temporal, renueva su vencimiento.
  const load = async (title: string, off: Record<string, number>, ends_at?: string) => {
    const list = existing.find(
      (l) => l.title === title || (title === TEMP_TITLE && l.title === OLD_TEMP_TITLE)
    )
    if (list) {
      if (ends_at) {
        await updatePriceListsWorkflow(container).run({
          input: { price_lists_data: [{ id: list.id, title, ends_at }] },
        })
      }
      return
    }
    const { data: products } = await query.graph({
      entity: "product",
      fields: ["handle", "variants.id", "variants.prices.amount", "variants.prices.currency_code"],
      filters: { handle: Object.keys(off) },
    })
    const prices = products.flatMap((product: any) =>
      product.variants.flatMap((variant: any) =>
        variant.prices
          .filter((p: any) => p.currency_code === "ars")
          .slice(0, 1)
          .map((p: any) => ({
            variant_id: variant.id,
            currency_code: "ars",
            amount: Math.round((p.amount * (100 - off[product.handle])) / 100),
          }))
      )
    )
    if (!prices.length) {
      logger.info("No están los productos de demostración: no se crearon ofertas.")
      return
    }

    await createPriceListsWorkflow(container).run({
      input: {
        price_lists_data: [
          { title, description: "Se puede borrar desde el panel", status: "active" as any, ends_at, prices },
        ],
      },
    })
  }

  await load(TITLE, OFF)
  await load(TEMP_TITLE, TEMP_OFF, endsAt)
  await container.resolve(Modules.SEARCH).reindex()
  logger.info("Campañas y ofertas de demostración listas. Las temporales vencen en 3 días.")
}
