"use client"

import { usePathname } from "next/navigation"
import { ReactNode, useEffect, useRef, useState } from "react"

type Props = {
  trigger: (open: boolean, toggle: () => void) => ReactNode
  children: ReactNode
  className?: string
  /** Para disparadores que navegan: con teclado, el foco abre el menú. */
  openOnFocus?: boolean
}

/** Menú que se abre al pasar el mouse; en pantallas táctiles, con el disparador. */
const HoverMenu = ({ trigger, children, className, openOnFocus }: Props) => {
  const [open, setOpen] = useState(false)
  const hovered = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pathname = usePathname()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => () => clearTimeout(timer.current), [])

  const hover = (inside: boolean) => {
    hovered.current = inside
    clearTimeout(timer.current)
    // La demora permite cruzar el hueco entre el disparador y el panel.
    if (inside) setOpen(true)
    else timer.current = setTimeout(() => setOpen(false), 150)
  }

  return (
    <div
      className={className}
      onPointerEnter={(e) => e.pointerType === "mouse" && hover(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && hover(false)}
      onFocus={(e) =>
        openOnFocus && e.target.matches(":focus-visible") && setOpen(true)
      }
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      {trigger(open, () => setOpen((o) => hovered.current || !o))}
      {open && (
        // Cierra al elegir una opción.
        <div onClick={(e) => (e.target as HTMLElement).closest("a, button") && setOpen(false)}>
          {children}
        </div>
      )}
    </div>
  )
}

export default HoverMenu
