import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { getOrdersListWorkflow } from "@medusajs/medusa/core-flows"
import { CHARGEBACK_MODULE } from "../modules/chargeback"
import ChargebackModuleService from "../modules/chargeback/service"
import { DELIVERY_PROOF_MODULE } from "../modules/delivery-proof"
import DeliveryProofModuleService from "../modules/delivery-proof/service"
import { evidence, Facts, Reason } from "./chargeback"
import { PROVINCES } from "./correo/address"
import { deliveryMethod, FULFILLMENT_FIELDS, KINDS, Method, METHODS, missingProofs } from "./delivery-proof"

const person = (o: any) => ({
  email: String(o.email ?? "").toLowerCase(),
  dni: String(o.shipping_address?.metadata?.dni ?? "").replace(/\D/g, ""),
})

/** Junta todo lo que hay guardado de la venta reclamada. */
export async function chargebackFile(container: MedusaContainer, id: string) {
  const service: ChargebackModuleService = container.resolve(CHARGEBACK_MODULE)
  const chargeback = await service.retrieveChargeback(id)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "email",
      "currency_code",
      "metadata",
      "region.metadata",
      "shipping_address.*",
      "items.product_title",
      "items.variant_title",
      "items.detail.quantity",
      "payment_collections.payments.provider_id",
      "payment_collections.payments.data",
      "payment_collections.payments.amount",
      "payment_collections.payments.captured_at",
      "fulfillments.shipped_at",
      "fulfillments.delivered_at",
      ...FULFILLMENT_FIELDS,
    ],
    filters: { id: chargeback.order_id },
  })
  const order = data[0] as any
  if (!order) throw new MedusaError(MedusaError.Types.NOT_FOUND, "No existe el pedido del caso")

  // shortcut: el total y las compras anteriores salen de los últimos 1000 pedidos.
  const { result } = await getOrdersListWorkflow(container).run({
    input: {
      fields: ["id", "display_id", "email", "status", "created_at", "total", "shipping_address.*", "fulfillments.*"],
      variables: { filters: { is_draft_order: false }, skip: 0, take: 1000, order: { created_at: "DESC" } },
    },
  })
  const orders = (result as any).rows as any[]
  const claimed = new Set(
    (await service.listChargebacks({ result: ["open", "submitted", "won", "lost"] }, { take: 1000 })).map((c) => c.order_id)
  )
  const me = person(order)
  const history = orders.filter((o) => {
    const other = person(o)
    return (
      o.id !== order.id &&
      !claimed.has(o.id) &&
      o.fulfillment_status === "delivered" &&
      ((!!me.dni && other.dni === me.dni) || (!!me.email && other.email === me.email))
    )
  })

  const proofService: DeliveryProofModuleService = container.resolve(DELIVERY_PROOF_MODULE)
  const proofs = await proofService.listDeliveryProofs({ order_id: order.id })
  const payment = (order.payment_collections ?? []).flatMap((c: any) => c.payments ?? []).find((p: any) => p.captured_at)
  const fulfillment = (order.fulfillments ?? []).find((f: any) => !f.canceled_at)
  const address = order.shipping_address
  const method: Method | undefined = fulfillment ? deliveryMethod(fulfillment) : undefined

  const facts: Facts = {
    operation: payment?.data?.payment_id ? String(payment.data.payment_id) : undefined,
    captured_at: payment?.captured_at && new Date(payment.captured_at).toISOString(),
    paid: Number(payment?.amount ?? 0),
    total: Number(orders.find((o) => o.id === order.id)?.total ?? payment?.amount ?? 0),
    currency: order.currency_code,
    buyer: {
      name: [address?.first_name, address?.last_name].filter(Boolean).join(" "),
      dni: me.dni,
      email: order.email ?? "",
      phone: address?.phone ?? "",
      address: [
        address?.address_1,
        address?.address_2,
        address?.city,
        // Se guarda como código ISO (ar-c) o como nombre.
        PROVINCES[String(address?.province ?? "").toUpperCase().replace("AR-", "")] ?? address?.province,
        address?.postal_code,
      ].filter(Boolean).join(", "),
    },
    terms_at: order.metadata?.terms_accepted_at as string | undefined,
    method: method ? METHODS[method] : undefined,
    tracking: (fulfillment?.labels ?? []).map((l: any) => l.tracking_number).filter(Boolean),
    shipped_at: fulfillment?.shipped_at && new Date(fulfillment.shipped_at).toISOString(),
    delivered_at: fulfillment?.delivered_at && new Date(fulfillment.delivered_at).toISOString(),
    files: proofs.map((p) => `${KINDS[p.kind]}: ${p.filename}`),
    missing_files: method ? missingProofs(method, proofs.map((p) => p.kind)).map((k) => KINDS[k].toLowerCase()) : [],
    history: history.map((o) => `Pedido #${o.display_id}, entregado`),
    products: order.items.map((i: any) => `${i.detail?.quantity ?? i.quantity} × ${i.product_title}, ${i.variant_title}`),
  }

  return {
    chargeback,
    order: { id: order.id as string, display_id: order.display_id as number },
    store: String(order.region?.metadata?.store_name ?? "Mi tienda"),
    sections: evidence(facts, chargeback.reason as Reason),
    proofs,
  }
}
