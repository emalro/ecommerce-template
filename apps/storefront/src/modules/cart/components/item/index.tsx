"use client"

import { Table, Text } from "@modules/common/components/ui"
import { updateLineItem } from "@lib/data/cart"
import { getPercentageDiff } from "@lib/util/get-percentage-diff"
import { convertToLocale } from "@lib/util/money"
import { HttpTypes } from "@medusajs/types"
import CartItemSelect from "@modules/cart/components/cart-item-select"
import ErrorMessage from "@modules/checkout/components/error-message"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LineItemUnitPrice from "@modules/common/components/line-item-unit-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Spinner from "@modules/common/icons/spinner"
import Thumbnail from "@modules/products/components/thumbnail"
import { useState } from "react"

type ItemProps = {
  item: HttpTypes.StoreCartLineItem
  type?: "full" | "preview"
  currencyCode: string
}

const Item = ({ item, type = "full", currencyCode }: ItemProps) => {
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const changeQuantity = async (quantity: number) => {
    setError(null)
    setUpdating(true)

    await updateLineItem({
      lineId: item.id,
      quantity,
    })
      .catch((err) => {
        setError(err.message)
      })
      .finally(() => {
        setUpdating(false)
      })
  }

  const unit = item.unit_price
  const before = item.compare_at_unit_price ?? unit
  const format = (amount: number) =>
    convertToLocale({ amount, currency_code: currencyCode })
  const href = `/products/${item.product_handle}`
  const thumbnail = (
    <Thumbnail
      thumbnail={item.thumbnail}
      images={item.variant?.product?.images}
      size="square"
    />
  )

  if (type === "full") {
    return (
      <li className="flex flex-wrap gap-4 p-5" data-testid="product-row">
        <LocalizedClientLink href={href} className="w-20 shrink-0 small:w-24">
          {thumbnail}
        </LocalizedClientLink>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <LocalizedClientLink
            href={href}
            className="txt-large text-ui-fg-base"
            data-testid="product-title"
          >
            {item.product_title}
          </LocalizedClientLink>
          <LineItemOptions variant={item.variant} data-testid="product-variant" />
          <div className="mt-2 flex items-center gap-4">
            <CartItemSelect
              value={item.quantity}
              onChange={(value) => changeQuantity(parseInt(value.target.value))}
              className="w-16 h-10 p-4"
              aria-label="Cantidad"
              data-testid="product-select-button"
            >
              {Array.from({ length: Math.max(10, item.quantity) }, (_, i) => (
                <option value={i + 1} key={i}>
                  {i + 1}
                </option>
              ))}
            </CartItemSelect>
            <DeleteButton id={item.id} data-testid="product-delete-button">
              Eliminar
            </DeleteButton>
            {updating && <Spinner />}
          </div>
          <ErrorMessage error={error} data-testid="product-error-message" />
        </div>
        <div className="ml-auto flex w-full flex-col items-end small:w-auto">
          {before > unit && (
            <span className="flex items-center gap-2 txt-small">
              <s className="text-ui-fg-muted">{format(before * item.quantity)}</s>
              <span className="rounded-soft bg-[#0a6b39] px-1 font-bold text-[#ffffff]">
                {getPercentageDiff(before, unit)}% OFF
              </span>
            </span>
          )}
          <span className="text-2xl text-ui-fg-base" data-testid="product-price">
            {format(item.total ?? unit * item.quantity)}
          </span>
          {item.quantity > 1 && (
            <span className="txt-small text-ui-fg-subtle">{format(unit)} c/u</span>
          )}
        </div>
      </li>
    )
  }

  // Fila compacta del resumen del checkout.
  return (
    <Table.Row className="w-full" data-testid="product-row">
      <Table.Cell className="!pl-0 p-4 w-24">
        <LocalizedClientLink href={href} className="flex w-16">
          {thumbnail}
        </LocalizedClientLink>
      </Table.Cell>

      <Table.Cell className="text-left">
        <Text className="txt-medium-plus text-ui-fg-base" data-testid="product-title">
          {item.product_title}
        </Text>
        <LineItemOptions variant={item.variant} data-testid="product-variant" />
      </Table.Cell>

      <Table.Cell className="!pr-0">
        <span className="!pr-0 flex flex-col items-end h-full justify-center">
          <span className="flex gap-x-1 ">
            <Text className="text-ui-fg-muted">{item.quantity}x </Text>
            <LineItemUnitPrice item={item} style="tight" currencyCode={currencyCode} />
          </span>
          <LineItemPrice item={item} style="tight" currencyCode={currencyCode} />
        </span>
      </Table.Cell>
    </Table.Row>
  )
}

export default Item
