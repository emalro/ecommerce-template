import {
  AuthenticatedMedusaRequest,
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from '@medusajs/framework/http'
import { z } from '@medusajs/framework/zod'
import { rateLimit } from '../lib/rate-limit'
import { requireDataToComplete, requireDataToPay } from '../lib/require-buyer-data'
import { cashCartNeedsPickup, cashSessionNeedsPickup } from '../lib/require-pickup-for-cash'
import { requireDeliveryProof } from '../lib/require-delivery-proof'
import { requireOrderReview } from '../lib/require-order-review'
import { refreshExpiredPrices } from '../lib/refresh-expired-prices'

const text = (max: number) => z.string().trim().min(1).max(max)
const TrackingSchema = z.object({
  fulfillment_id: z.string().min(1),
  tracking_number: text(100),
})
const DeliveryProofSchema = z.object({
  kind: z.enum(['receipt', 'slip', 'screenshot']),
  filename: text(200),
  content: z.string().min(1).max(7_000_000),
})
const ReviewSchema = z.object({ action: z.enum(['approve', 'undispute']) })
const ChargebackSchema = z.object({
  display_id: z.number().int().positive(),
  case_number: text(60),
  reason: z.enum(['not_received', 'unrecognized', 'not_as_described', 'other']),
  amount: z.number().positive(),
  due_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)), 'La fecha no es válida'),
})
const ChargebackResultSchema = z.object({ result: z.enum(['open', 'submitted', 'won', 'lost', 'discarded']) })
const RiskRulesSchema = z.object({
  chargeback: z.boolean(),
  identity: z.boolean(),
  frequency: z.boolean(),
  first_purchase: z.boolean(),
  card_holder: z.boolean(),
  max_orders: z.number().int().min(2).max(50),
  window_minutes: z.number().int().min(1).max(1440),
  amount_times: z.number().min(2).max(100),
})
const CorreoImportSchema = z.object({ order_ids: z.array(z.string().min(1)).min(1).max(100) })
const BulkImportSchema = z.object({
  csv: z.string().min(1).max(500_000),
  photos: z.record(z.string().max(200), z.string().max(2000)),
  confirm: z.boolean(),
})
const BulkPriceSchema = z.object({
  category_id: z.string().max(100).nullish(),
  collection_id: z.string().max(100).nullish(),
  percent: z.number().min(-90).max(500).refine((n) => n !== 0, 'El porcentaje no puede ser 0'),
  round: z.boolean(),
  token: z.string().max(1_000_000).optional(),
})
// Solo rutas propias o https: nada de javascript: en un enlace de la portada.
const url = z.string().trim().max(2000).regex(/^(https?:\/\/|\/)\S*$/, 'Tiene que empezar con https:// o /').nullish()
const date = z.string().datetime({ offset: true }).nullish()
const CampaignSchema = z
  .object({
    title: text(100),
    text: z.string().trim().max(200).nullish(),
    button_text: z.string().trim().max(30).nullish(),
    image: url,
    image_mobile: url,
    category_id: z.string().max(100).nullish(),
    link: url,
    starts_at: date,
    ends_at: date,
    paused: z.boolean().optional(),
    show_countdown: z.boolean().optional(),
    price_list_id: z.string().max(100).nullish(),
    placement: z.enum(['carousel', 'listing']).optional(),
    product_id: z.string().max(100).nullish(),
    image_only: z.boolean().optional(),
  })
  .refine((c) => !c.image_only || !!c.image, { message: 'Para mostrar solo la imagen, subí una foto', path: ['image'] })
  .refine((c) => c.placement !== 'listing' || !c.price_list_id, {
    message: 'Las tarjetas de los listados no usan lista de precios',
    path: ['price_list_id'],
  })
  .refine((c) => !c.starts_at || !c.ends_at || Date.parse(c.starts_at) < Date.parse(c.ends_at), {
    message: 'La fecha de fin tiene que ser posterior al inicio',
    path: ['ends_at'],
  })
const QuoteSchema = z.object({
  postal_code: z.string().trim().regex(/^([A-Za-z]?\d{4}|[A-Za-z]\d{4}[A-Za-z]{3})$/),
  variant_id: text(100),
})
const WithdrawalSchema = z.object({
  name: text(100),
  email: z.string().trim().email().max(200),
  order_number: text(30),
  message: z.string().trim().max(1000).optional(),
})

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    // Una oferta vencida no se cobra: el carrito se recalcula al verlo y antes de pagar.
    { method: ['GET'], matcher: '/store/carts/:id', middlewares: [refreshExpiredPrices] },
    { method: ['POST'], matcher: '/store/payment-collections', middlewares: [refreshExpiredPrices] },
    {
      method: ['POST'],
      matcher: '/admin/bulk-import',
      bodyParser: { sizeLimit: '1mb' },
      middlewares: [validateAndTransformBody(BulkImportSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/bulk-prices',
      bodyParser: { sizeLimit: '2mb' },
      middlewares: [validateAndTransformBody(BulkPriceSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/store-campaigns',
      middlewares: [validateAndTransformBody(CampaignSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/store-campaigns/:id',
      middlewares: [validateAndTransformBody(CampaignSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/correo/import',
      middlewares: [validateAndTransformBody(CorreoImportSchema)],
    },
    // Cada uno de estos manda un email: se limita para que no puedan llenarle la casilla a nadie.
    {
      method: ['POST'],
      matcher: '/auth/:actor_type/emailpass/reset-password',
      middlewares: [rateLimit(3, 15, (req) => (req.body as { identifier?: unknown })?.identifier)],
    },
    {
      method: ['POST'],
      matcher: '/admin/orders/:id/tracking',
      middlewares: [validateAndTransformBody(TrackingSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/orders/:id/delivery-proofs',
      bodyParser: { sizeLimit: '8mb' },
      middlewares: [validateAndTransformBody(DeliveryProofSchema)],
    },
    {
      method: ['POST'],
      matcher: '/admin/orders/:id/fulfillments/:fulfillment_id/mark-as-delivered',
      middlewares: [requireDeliveryProof],
    },
    { method: ['POST'], matcher: '/admin/orders/:id/fulfillments', middlewares: [requireOrderReview] },
    { method: ['POST'], matcher: '/admin/chargebacks', middlewares: [validateAndTransformBody(ChargebackSchema)] },
    { method: ['POST'], matcher: '/admin/chargebacks/:id', middlewares: [validateAndTransformBody(ChargebackResultSchema)] },
    { method: ['POST'], matcher: '/admin/order-reviews', middlewares: [validateAndTransformBody(RiskRulesSchema)] },
    { method: ['POST'], matcher: '/admin/order-reviews/:order_id', middlewares: [validateAndTransformBody(ReviewSchema)] },
    { method: ['POST'], matcher: '/store/payment-collections/:id/payment-sessions', middlewares: [requireDataToPay, cashSessionNeedsPickup] },
    { method: ['POST'], matcher: '/store/carts/:id/complete', middlewares: [requireDataToComplete, cashCartNeedsPickup] },
    {
      method: ['POST'],
      matcher: '/store/customers/me/claim-orders',
      middlewares: [
        authenticate('customer', ['session', 'bearer']),
        rateLimit(3, 15, (req) => (req as AuthenticatedMedusaRequest).auth_context.actor_id),
      ],
    },
    {
      method: ['POST'],
      matcher: '/store/withdrawals',
      middlewares: [
        validateAndTransformBody(WithdrawalSchema),
        rateLimit(5, 60, (req) => (req.validatedBody as { email: string }).email),
      ],
    },
    // Cada consulta le pega a la API de Correo.
    {
      method: ['POST'],
      matcher: '/store/shipping-quote',
      middlewares: [validateAndTransformBody(QuoteSchema), rateLimit(20, 10, (req) => req.ip)],
    },
    {
      method: ['POST'],
      matcher: '/store/search',
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
  ],
})
