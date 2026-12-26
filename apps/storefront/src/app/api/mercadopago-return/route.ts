import { placeOrder } from "@lib/data/cart"
import { getCartId } from "@lib/data/cookies"
import { unstable_rethrow } from "next/navigation"
import { NextRequest, NextResponse } from "next/server"

// Mercado Pago devuelve al comprador aca. El backend consulta el pago a la API:
// no se confia en los parametros de la URL.
export async function GET(req: NextRequest) {
  const cartId = await getCartId()

  if (cartId) {
    try {
      // Si el pago esta aprobado, redirige a la confirmacion del pedido.
      await placeOrder(cartId)
    } catch (error) {
      unstable_rethrow(error)
    }
  }

  return NextResponse.redirect(
    `${req.nextUrl.origin}/checkout?step=review&mp=sin_confirmar`
  )
}
