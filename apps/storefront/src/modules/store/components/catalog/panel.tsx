"use client"

import { useState } from "react"

/** En el celular los filtros arrancan cerrados para que se vean los productos. */
export default function FilterPanel({ results, children }: { results: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <aside className="small:w-[250px] small:shrink-0">
      <button
        type="button"
        className="small:hidden w-full h-11 border border-ui-border-base rounded-rounded txt-medium-plus"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? "Ocultar filtros" : "Filtrar y ordenar"}
      </button>
      <div className={`${open ? "block" : "hidden"} small:block`}>
        {children}
        <button
          type="button"
          className="small:hidden mt-3 w-full h-11 rounded-rounded bg-[var(--accent)] text-[var(--accent-text)] txt-medium-plus"
          onClick={() => setOpen(false)}
        >
          Ver {results} {results === 1 ? "producto" : "productos"}
        </button>
      </div>
    </aside>
  )
}

/** Formulario GET común. Los campos vacíos no viajan, para que la dirección quede limpia. */
export function PriceForm(props: { className: string; children: React.ReactNode }) {
  return (
    <form
      method="get"
      {...props}
      onSubmit={(e) => e.currentTarget.querySelectorAll("input").forEach((i) => (i.disabled = !i.value))}
    />
  )
}
