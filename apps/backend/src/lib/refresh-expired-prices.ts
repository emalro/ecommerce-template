import { MedusaNextFunction, MedusaRequest, MedusaResponse } from '@medusajs/framework/http'
import { ContainerRegistrationKeys, Modules } from '@medusajs/framework/utils'
import { refreshCartItemsWorkflow } from '@medusajs/medusa/core-flows'
import { PRICE_CHANGE_MODULE } from '../modules/price-change'
import PriceChangeModuleService from '../modules/price-change/service'
import { pricesAreStale } from './temporary-offers'

/**
 * Medusa guarda el precio al agregar al carrito: si desde entonces empezó, venció o
 * cambió una lista de precios o hubo un cambio en bloque, se recalcula antes de mostrar el carrito o cobrarlo.
 */
export async function refreshExpiredPrices(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const cartId = req.params.id ?? (req.body as { cart_id?: string })?.cart_id

  try {
    const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
    const {
      data: [cart],
    } = await query.graph({
      entity: 'cart',
      fields: [
        'completed_at',
        'items.updated_at',
        'payment_collection.payment_sessions.created_at',
      ],
      filters: { id: cartId },
    })

    if (cart && !cart.completed_at && cart.items?.length) {
      const lists = await req.scope.resolve(Modules.PRICING).listPriceLists({}, { take: 100 })
      const sessions = (cart as any).payment_collection?.payment_sessions ?? []

      const changes: PriceChangeModuleService = req.scope.resolve(PRICE_CHANGE_MODULE)
      const [last] = await changes.listPriceChanges(
        {},
        { take: 1, order: { updated_at: 'DESC' }, select: ['id', 'updated_at'] }
      )

      if (pricesAreStale(last ? [...lists, last] : lists, cart.items as any[], sessions)) {
        await refreshCartItemsWorkflow(req.scope).run({
          input: { cart_id: cartId!, force_refresh: true },
        })
      }
    }
  } catch (error) {
    // Un fallo acá no puede dejar a la tienda sin carrito.
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .error(`No se pudieron actualizar los precios del carrito ${cartId}: ${(error as Error).message}`)
  }

  next()
}
