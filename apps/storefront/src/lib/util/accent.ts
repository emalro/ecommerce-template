const DEFAULT_ACCENT = "#7a1f4d"

/** Color de la tienda y el color de texto que se lee encima (blanco o negro). */
export function accentColors(value: string) {
  const accent = /^#[0-9a-f]{6}$/i.test(value) ? value : DEFAULT_ACCENT
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(accent.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179

  return { "--accent": accent, "--accent-text": light ? "#000000" : "#ffffff" }
}
