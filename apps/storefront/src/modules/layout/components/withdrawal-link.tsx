"use client"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { usePathname } from "next/navigation"

// Disposición 954/2025: tiene que verse a simple vista en el primer acceso, se entre por donde se entre.
// Va dentro del encabezado. En la portada lo cumple la primera tarjeta, así que no se repite.
export default function WithdrawalLink() {
  const pathname = usePathname()
  if (/^\/[a-z]{2}\/?$/.test(pathname)) return null

  return (
    <LocalizedClientLink
      href="/arrepentimiento"
      className="shrink-0 whitespace-nowrap py-1 underline hover:text-ui-fg-base"
      data-testid="withdrawal-link"
    >
      Botón de arrepentimiento
    </LocalizedClientLink>
  )
}
