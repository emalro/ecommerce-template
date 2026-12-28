import { parse } from "csv-parse/sync"
import { slug } from "./demo-catalog-data"

export const COLUMNS = ["nombre", "categoria", "marca", "descripcion", "talle", "color", "precio", "stock", "peso", "foto"]
export const MAX_ROWS = 1000

export type ImportVariant = {
  size: string
  color: string
  price: number
  stock: number
  weight?: number
}
export type ImportProduct = {
  title: string
  handle: string
  category: string
  brand: string
  description: string
  /** Fotos por color ("" si el producto no tiene colores). */
  photos: Record<string, string[]>
  variants: ImportVariant[]
}
export type ImportError = { row: number; message: string }

export const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase()

// Formato argentino: 12500, 12.500 o 12.500,50. "12500.50" se rechaza por ambiguo.
export const amount = (text: string) =>
  /^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(text) ? Number(text.replace(/\./g, "").replace(",", ".")) : NaN

export const isUrl = (photo: string) => /^https?:\/\//.test(photo)

/** Cada fila es una variante; las filas con el mismo nombre forman un producto. */
export function parseCatalog(csv: string, photoNames: string[]) {
  const errors: ImportError[] = []
  const products = new Map<string, ImportProduct>()
  const fail = (row: number, message: string) => errors.push({ row, message })
  const result = () => ({ products: [...products.values()], errors })

  let rows: string[][]
  try {
    const firstLine = csv.split("\n", 1)[0]
    rows = parse(csv, {
      bom: true,
      delimiter: firstLine.includes(";") ? ";" : ",",
      trim: true,
      relax_column_count: true,
    })
  } catch {
    fail(1, "No se pudo leer el archivo. Guardalo como CSV.")
    return result()
  }

  const header = (rows.shift() ?? []).map(plain)
  const missing = ["nombre", "categoria", "precio", "stock"].filter((c) => !header.includes(c))
  if (missing.length) {
    fail(1, `Faltan las columnas: ${missing.join(", ")}`)
    return result()
  }
  if (rows.length > MAX_ROWS) {
    fail(1, `Hasta ${MAX_ROWS} filas por archivo.`)
    return result()
  }

  const available = new Set(photoNames.map(plain))
  rows.forEach((cells, index) => {
    const row = index + 2 // como la numera la planilla
    const get = (column: string) => (cells[header.indexOf(column)] ?? "").trim()
    if (cells.every((c) => !c.trim())) return

    const title = get("nombre")
    const handle = slug(title).replace(/^-+|-+$/g, "")
    if (!handle) return fail(row, "Falta el nombre")
    const price = amount(get("precio"))
    if (!(price > 0)) return fail(row, "El precio tiene que ser un número, como 12500 o 12.500,50")
    if (!/^\d+$/.test(get("stock"))) return fail(row, "El stock tiene que ser un número entero")
    if (get("peso") && !/^\d+$/.test(get("peso"))) return fail(row, "El peso va en gramos, sin decimales")

    let product = products.get(handle)
    if (!product) {
      if (!get("categoria")) return fail(row, "Falta la categoría")
      product = {
        title,
        handle,
        category: get("categoria"),
        brand: get("marca"),
        description: get("descripcion"),
        photos: {},
        variants: [],
      }
      products.set(handle, product)
    }

    // "azul" y "Azul" son el mismo color: vale como se escribió la primera vez.
    const canonical = (key: "size" | "color", value: string) =>
      product!.variants.find((v) => plain(v[key]) === plain(value))?.[key] ?? value
    const [size, color] = [canonical("size", get("talle")), canonical("color", get("color"))]
    const first = product.variants[0]
    if (first && (!!first.size !== !!size || !!first.color !== !!color)) {
      return fail(row, "Las filas de un mismo producto tienen que completar talle y color de la misma forma")
    }
    if (product.variants.some((v) => plain(v.size) === plain(size) && plain(v.color) === plain(color))) {
      return fail(row, "Esta combinación de talle y color está repetida")
    }

    const photos = get("foto").split("|").map((p) => p.trim()).filter(Boolean)
    const unknown = photos.find((p) => !isUrl(p) && !available.has(plain(p)))
    if (unknown) return fail(row, `No elegiste la foto "${unknown}"`)
    if (photos.length) {
      product.photos[color] = [...new Set([...(product.photos[color] ?? []), ...photos])]
    }

    product.variants.push({
      size,
      color,
      price,
      stock: Number(get("stock")),
      weight: get("peso") ? Number(get("peso")) : undefined,
    })
  })

  if (!errors.length && !products.size) fail(1, "El archivo no tiene productos.")
  return result()
}
