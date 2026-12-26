"use server"

import { sdk } from "@lib/config"
import medusaError from "@lib/util/medusa-error"
import { getAuthHeaders } from "./cookies"
import { HttpTypes } from "@medusajs/types"

export const retrieveOrder = async (id: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const order = await sdk.client
    .fetch<HttpTypes.StoreOrderResponse>(`/store/orders/${id}`, {
      method: "GET",
      query: {
        fields:
          "*payment_collections.payments,*items,*items.metadata,*items.variant,*items.product",
      },
      headers,
      // El pago se confirma desde el panel: sin caché para no mostrar "pendiente" de más.
      cache: "no-store",
    })
    .then(({ order }) => order)
    .catch((err) => medusaError(err))

  const tracking = await sdk.client
    .fetch<{ tracking: { number: string; url?: string }[] }>(
      `/store/orders/${id}/tracking`,
      { headers, cache: "no-store" }
    )
    .then((res) => res.tracking)
    .catch(() => [])

  return { ...order, tracking }
}

export const listOrders = async (
  limit: number = 10,
  offset: number = 0,
  filters?: Record<string, unknown>
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<HttpTypes.StoreOrderListResponse>(`/store/orders`, {
      method: "GET",
      query: {
        limit,
        offset,
        order: "-created_at",
        fields: "*items,+items.metadata,*items.variant,*items.product",
        ...filters,
      },
      headers,
      // Un pedido puede vincularse desde otro dispositivo: la lista no se cachea.
      cache: "no-store",
    })
    .then(({ orders }) => orders)
    .catch((err) => medusaError(err))
}

export const claimGuestOrders = async (): Promise<{
  sent: number | null
  error: string | null
}> => {
  const headers = await getAuthHeaders()

  return sdk.client
    .fetch<{ sent: number }>("/store/customers/me/claim-orders", {
      method: "POST",
      headers,
    })
    .then(({ sent }) => ({ sent, error: null }))
    .catch((err) => ({
      sent: null,
      error:
        err.status === 429
          ? "Ya lo intentaste varias veces. Esperá unos minutos."
          : "No pudimos buscar tus compras. Probá de nuevo.",
    }))
}

export const claimOrder = async (orderId: string, token: string) => {
  return sdk.client
    .fetch("/store/order-claims", {
      method: "POST",
      body: { order_id: orderId, token },
    })
    .then(() => ({ success: true, error: null }))
    .catch((err) => ({ success: false, error: String(err.message) }))
}

export const acceptTransferRequest = async (id: string, token: string) => {
  const headers = await getAuthHeaders()

  return await sdk.store.order
    .acceptTransfer(id, { token }, {}, headers)
    .then(({ order }) => ({ success: true, error: null, order }))
    .catch((err) => ({ success: false, error: err.message, order: null }))
}

export const declineTransferRequest = async (id: string, token: string) => {
  const headers = await getAuthHeaders()

  return await sdk.store.order
    .declineTransfer(id, { token }, {}, headers)
    .then(({ order }) => ({ success: true, error: null, order }))
    .catch((err) => ({ success: false, error: err.message, order: null }))
}
