// Orden de las secciones de la portada, guardado como "temporary,offers,-rows" (con "-" no se muestra).
// La tienda tiene una copia en lib/util/home-layout.ts.
export const HOME_SECTIONS = ["temporary", "offers", "categories", "rows"] as const

export type HomeSection = { id: (typeof HOME_SECTIONS)[number]; visible: boolean }

/** Ignora lo desconocido y repetido; lo que falta va al final, visible. */
export function parseHomeLayout(value: string): HomeSection[] {
  const layout: HomeSection[] = []
  for (const part of [...value.split(","), ...HOME_SECTIONS]) {
    const id = HOME_SECTIONS.find((s) => s === part.trim().replace(/^-/, ""))
    if (id && !layout.some((s) => s.id === id)) {
      layout.push({ id, visible: !part.trim().startsWith("-") })
    }
  }
  return layout
}
