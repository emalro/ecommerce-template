"use client"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { usePathname } from "next/navigation"

// Disposición 954/2025: tiene que verse a simple vista en el primer acceso, se entre por donde se entre.
// En la portada lo cumple la primera tarjeta, así que la franja no se repite.
export default function WithdrawalBar() {
  const pathname = usePathname()
  if (/^\/[a-z]{2}\/?$/.test(pathname)) return null

  return (
    <div className="border-b border-ui-border-base bg-ui-bg-subtle text-center py-2">
      <LocalizedClientLink
        href="/arrepentimiento"
        className="txt-compact-small-plus uppercase underline"
        data-testid="withdrawal-link"
      >
        Botón de arrepentimiento
      </LocalizedClientLink>
    </div>
  )
}
