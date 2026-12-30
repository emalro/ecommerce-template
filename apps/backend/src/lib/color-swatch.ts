// Copia de storefront/src/lib/util/color-swatch.ts; un test compara que coincidan.
import { slugify } from "./catalog-filters"

// Un color que no esté acá se muestra con su nombre, sin círculo.
const COLORS: Record<string, string> = {
  negro: "#1f1f23",
  blanco: "#ffffff",
  gris: "#9ca3af",
  azul: "#1e3a8a",
  celeste: "#7dd3fc",
  verde: "#2f6b4f",
  rojo: "#b91c1c",
  bordo: "#7a1f4d",
  rosa: "#f472b6",
  violeta: "#6d28d9",
  amarillo: "#facc15",
  naranja: "#ea580c",
  beige: "#d9c7a3",
  marron: "#6b4226",
}

export const swatch = (name: string) => COLORS[slugify(name)]
