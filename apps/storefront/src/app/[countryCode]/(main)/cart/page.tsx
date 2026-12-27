import { retrieveCart } from "@lib/data/cart"
import { retrieveCustomer } from "@lib/data/customer"
import { getStoreConfig } from "@lib/data/store"
import CartTemplate from "@modules/cart/templates"
import { Metadata } from "next"
import { notFound } from "next/navigation"

export const metadata: Metadata = {
  title: "Carrito",
  description: "Mirá tu carrito",
}

export default async function Cart() {
  const cart = await retrieveCart().catch((error) => {
    console.error(error)
    return notFound()
  })

  const customer = await retrieveCustomer()

  const { freeShippingFrom } = await getStoreConfig()

  return (
    <CartTemplate cart={cart} customer={customer} freeShippingFrom={freeShippingFrom} />
  )
}
