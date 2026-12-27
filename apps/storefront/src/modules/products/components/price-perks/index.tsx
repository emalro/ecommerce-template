import { hasFreeShipping, installmentsText, Perks } from "@lib/util/perks"

const PricePerks = ({
  price,
  currency,
  perks,
}: {
  price: number
  currency: string
  perks: Perks
}) => {
  const installments = installmentsText(price, currency, perks)
  return (
    <>
      {installments && <span className="txt-small text-ui-fg-subtle">{installments}</span>}
      {hasFreeShipping(price, perks) && (
        <span className="txt-small-plus text-[#0a6b39] dark:text-[#63d29a]">Envío gratis</span>
      )}
    </>
  )
}

export default PricePerks
