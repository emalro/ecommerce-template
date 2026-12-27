// Datos inventados del catálogo de demostración. Imágenes: static/demo-<image>-<color>.png

export const BRANDS = {
  "nimbo-basicos": "Nimbo Básicos",
  anden: "Andén",
  "cumbre-norte": "Cumbre Norte",
  orilla: "Orilla",
  "paso-firme": "Paso Firme",
  "taller-cuero": "Taller Cuero",
}

// [nombre, handle, categoría madre]
export const CATEGORIES: [string, string, string?][] = [
  ["Remeras", "remeras"],
  ["Buzos", "buzos"],
  ["Pantalones", "pantalones"],
  ["Camperas", "camperas"],
  ["Calzado", "calzado"],
  ["Accesorios", "accesorios"],
  ["Marroquinería", "marroquineria"],
  ["Zapatillas", "zapatillas", "calzado"],
  ["Zapatos", "zapatos", "calzado"],
  ["Ojotas", "ojotas", "calzado"],
  ["Gorras y sombreros", "gorras-y-sombreros", "accesorios"],
  ["Anteojos", "anteojos", "accesorios"],
  ["Anteojos de sol", "anteojos-de-sol", "accesorios"],
  ["Medias", "medias", "accesorios"],
  ["Cinturones", "cinturones", "accesorios"],
  ["Mochilas", "mochilas", "marroquineria"],
  ["Carteras", "carteras", "marroquineria"],
  ["Billeteras", "billeteras", "marroquineria"],
]

// Productos de la carga inicial: solo se les asigna marca.
export const ORIGINAL_BRANDS: Record<string, keyof typeof BRANDS> = {
  "remera-basica": "nimbo-basicos",
  "buzo-canguro": "anden",
  "pantalon-jogger": "anden",
  "gorra-clasica": "nimbo-basicos",
}

const ROPA = ["S", "M", "L", "XL"]
const UNICO = ["Único"]

// "Talle" muestra la guía de talles de ropa; calzado y medias usan "Número".
const KINDS = {
  ropa: { option: "Talle", values: ROPA, box: [30, 4, 22] },
  abrigo: { option: "Talle", values: ROPA, box: [40, 12, 30] },
  calzado: { option: "Número", values: ["37", "38", "39", "40", "41", "42", "43"], box: [33, 13, 21] },
  medias: { option: "Número", values: ["35-38", "39-42", "43-46"], box: [20, 4, 12] },
  cinturon: { option: "Largo", values: ["90 cm", "100 cm", "110 cm"], box: [18, 5, 18] },
  chico: { option: "Talle", values: UNICO, box: [17, 6, 8] },
  grande: { option: "Talle", values: UNICO, box: [40, 14, 30] },
}

// [nombre, categoría, marca, precio ARS, peso g, tipo, imagen, colores, % de descuento]
type Row = [string, string, keyof typeof BRANDS, number, number, keyof typeof KINDS, string, string, number?]

const ROWS: Row[] = [
  ["Remera oversize", "remeras", "anden", 24000, 280, "ropa", "remera", "negro gris verde"],
  ["Remera de algodón peinado", "remeras", "nimbo-basicos", 21000, 230, "ropa", "remera", "blanco azul bordo"],
  ["Remera deportiva", "remeras", "cumbre-norte", 26000, 180, "ropa", "remera", "azul negro", 15],
  ["Buzo cuello redondo", "buzos", "nimbo-basicos", 39000, 600, "ropa", "buzo", "gris negro bordo"],
  ["Buzo liviano", "buzos", "orilla", 34000, 450, "ropa", "buzo", "azul gris"],
  ["Pantalón cargo", "pantalones", "cumbre-norte", 48000, 600, "ropa", "pantalon", "beige negro"],
  ["Jean recto", "pantalones", "anden", 52000, 700, "ropa", "pantalon", "azul negro gris", 20],
  ["Bermuda de gabardina", "pantalones", "orilla", 29000, 350, "ropa", "short", "beige azul"],
  ["Short de baño", "pantalones", "orilla", 22000, 200, "ropa", "short", "azul negro"],
  ["Campera rompeviento", "camperas", "cumbre-norte", 68000, 450, "abrigo", "campera", "verde negro azul"],
  ["Campera inflable", "camperas", "cumbre-norte", 115000, 900, "abrigo", "campera", "negro azul", 25],
  ["Campera de jean", "camperas", "anden", 74000, 800, "abrigo", "campera", "azul negro"],
  ["Zapatillas urbanas", "zapatillas", "paso-firme", 82000, 900, "calzado", "zapatillas", "blanco negro"],
  ["Zapatillas running", "zapatillas", "paso-firme", 98000, 800, "calzado", "zapatillas", "azul negro", 20],
  ["Zapatos de cuero", "zapatos", "taller-cuero", 105000, 1100, "calzado", "zapatos", "marron negro"],
  ["Mocasines", "zapatos", "taller-cuero", 89000, 850, "calzado", "zapatos", "marron"],
  ["Ojotas de goma", "ojotas", "orilla", 14000, 350, "calzado", "ojotas", "negro azul bordo"],
  ["Sandalias de playa", "ojotas", "orilla", 19000, 400, "calzado", "ojotas", "negro bordo", 30],
  ["Sombrero pilusa", "gorras-y-sombreros", "orilla", 16000, 100, "chico", "sombrero", "beige verde negro"],
  ["Sombrero de ala ancha", "gorras-y-sombreros", "orilla", 23000, 180, "grande", "sombrero", "beige", 15],
  ["Anteojos de lectura", "anteojos", "nimbo-basicos", 18000, 90, "chico", "anteojos", "negro marron"],
  ["Armazón clásico", "anteojos", "anden", 36000, 90, "chico", "anteojos", "marron negro"],
  ["Anteojos de sol polarizados", "anteojos-de-sol", "orilla", 42000, 110, "chico", "anteojos-sol", "negro marron"],
  ["Anteojos de sol retro", "anteojos-de-sol", "anden", 31000, 110, "chico", "anteojos-sol", "marron negro", 20],
  ["Medias cortas pack x3", "medias", "nimbo-basicos", 9000, 120, "medias", "medias", "blanco negro gris"],
  ["Medias de trekking", "medias", "cumbre-norte", 12000, 150, "medias", "medias", "gris negro"],
  ["Cinturón de cuero", "cinturones", "taller-cuero", 27000, 250, "cinturon", "cinturon", "marron negro"],
  ["Mochila urbana", "mochilas", "cumbre-norte", 58000, 750, "grande", "mochila", "negro verde bordo", 15],
  ["Mochila compacta", "mochilas", "anden", 39000, 500, "grande", "mochila", "negro bordo"],
  ["Cartera de mano", "carteras", "taller-cuero", 66000, 600, "grande", "cartera", "bordo negro marron"],
  ["Bolso tote", "carteras", "orilla", 33000, 400, "grande", "cartera", "negro marron", 25],
  ["Billetera de cuero", "billeteras", "taller-cuero", 25000, 120, "chico", "billetera", "marron negro"],
]

const COLOR_NAMES: Record<string, string> = {
  negro: "Negro",
  blanco: "Blanco",
  azul: "Azul",
  gris: "Gris",
  marron: "Marrón",
  bordo: "Bordó",
  verde: "Verde",
  beige: "Beige",
}

export const slug = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-")

export const PRODUCTS = ROWS.map(([title, category, brand, price, weight, kind, image, colors, off]) => {
  const { option, values, box } = KINDS[kind]
  const keys = colors.split(" ")
  return {
    title,
    handle: slug(title),
    category,
    brand,
    price,
    weight,
    box,
    off,
    option,
    sizes: values,
    colors: keys.map((key) => COLOR_NAMES[key]),
    images: keys.map((key) => `demo-${image}-${key}.png`),
  }
})

// Stock variado, para que la demo muestre "Quedan N unidades" y "Sin stock".
export const demoStock = (index: number) => (index % 11 === 5 ? 0 : index % 7 === 3 ? 4 : 50)
