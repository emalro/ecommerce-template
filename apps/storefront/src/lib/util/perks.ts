import { convertToLocale } from "./money"

export type Perks = { installments: number; freeShippingFrom: number }

export const installmentsText = (price: number, currency: string, { installments }: Perks) =>
  installments > 1
    ? `${installments} cuotas sin interés de ${convertToLocale({ amount: price / installments, currency_code: currency })}`
    : null

export const hasFreeShipping = (price: number, { freeShippingFrom }: Perks) =>
  freeShippingFrom > 0 && price >= freeShippingFrom
