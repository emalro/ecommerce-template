import { convertToLocale } from "@lib/util/money"
import { parsePageText } from "@lib/util/page-text"
import { formatDayRange, StorePolicies } from "@lib/util/store-policies"

export const formatShippingRate = (rate: number, currencyCode: string) =>
  rate === 0 ? "Gratis" : convertToLocale({ amount: rate, currency_code: currencyCode })

export const PolicyPage = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div className="content-container py-12 max-w-3xl" data-testid="policy-page">
    <h1 className="text-2xl-semi mb-8">{title}</h1>
    <div className="flex flex-col gap-6 text-base-regular text-ui-fg-base">
      {children}
    </div>
  </div>
)

export const PoliciesUnavailable = () => (
  <p className="text-ui-fg-subtle">
    Todavía no se publicó la política para esta región.
  </p>
)

export const ShippingSummary = ({
  policies,
  currencyCode,
}: {
  policies: StorePolicies
  currencyCode: string
}) => (
  <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
    <dt className="text-ui-fg-subtle">Costo de envío</dt>
    <dd>{formatShippingRate(policies.shippingRate, currencyCode)}</dd>
    <dt className="text-ui-fg-subtle">Preparación</dt>
    <dd>{formatDayRange(policies.handlingDays)} días hábiles</dd>
    <dt className="text-ui-fg-subtle">Entrega</dt>
    <dd>{formatDayRange(policies.transitDays)} días hábiles después del despacho</dd>
  </dl>
)

export const PlaceholderNotice = () => (
  <p className="text-ui-fg-subtle" data-testid="policy-placeholder">
    Este es un texto de ejemplo. Reemplazalo por el de tu tienda antes de publicar.
  </p>
)

export const PageText = ({ text }: { text: string }) => (
  <>
    {parsePageText(text).map((block, i) =>
      block.type === "title" ? (
        <h2 key={i} className="text-xl-semi">{block.text}</h2>
      ) : block.type === "list" ? (
        <ul key={i} className="list-disc pl-5">
          {block.items.map((item, j) => <li key={j}>{item}</li>)}
        </ul>
      ) : block.type === "image" ? (
        <img key={i} src={block.src} alt={block.alt} loading="lazy" className="h-auto w-full rounded-md" />
      ) : (
        <p key={i} className="break-words">{block.text}</p>
      )
    )}
  </>
)
