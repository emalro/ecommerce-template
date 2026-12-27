const DEFAULT_ACCENT = "#7a1f4d"

type Rgb = number[]

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (c: Rgb) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")

const luminance = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const x = v / 255
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(toRgb(a)), luminance(toRgb(b))]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** Aclara u oscurece el color hasta que se lea sobre ese fondo. */
const readable = (color: Rgb, background: string, towards: number) => {
  let c = color
  for (let i = 0; i < 40 && contrast(toHex(c), background) < 4.5; i++) {
    c = c.map((v) => v + (towards - v) * 0.1)
  }
  return toHex(c)
}

/** Color de la tienda y sus derivados para que se lean en modo claro y oscuro. */
export function accentColors(value: string) {
  const accent = /^#[0-9a-f]{6}$/i.test(value) ? value : DEFAULT_ACCENT
  const rgb = toRgb(accent)
  const tint = (base: Rgb) => toHex(rgb.map((v, i) => base[i] + (v - base[i]) * 0.14))
  const soft = tint([255, 255, 255])
  const softDark = tint([29, 31, 36])

  return {
    "--accent": accent,
    "--accent-text": contrast(accent, "#000000") > contrast(accent, "#ffffff") ? "#000000" : "#ffffff",
    "--accent-soft-light": soft,
    "--accent-soft-dark": softDark,
    "--accent-link-light": readable(rgb, soft, 0),
    // En oscuro el fondo difícil es el más claro de los dos.
    "--accent-link-dark": readable(rgb, luminance(toRgb(softDark)) > luminance(toRgb("#1d1f24")) ? softDark : "#1d1f24", 255),
  }
}
