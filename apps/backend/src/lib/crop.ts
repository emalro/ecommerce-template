// Medidas finales de las fotos de portada, al doble o más de lo que ocupan en pantalla.
export const SIZES = {
  desktop: { width: 1920, height: 500 },
  mobile: { width: 780, height: 560 },
  // Tarjeta entre los productos.
  card: { width: 600, height: 900 },
}

export const MAX_UPLOAD_MB = 10

/** Parte de la foto original que queda: zoom desde 1; x e y de 0 (izquierda, arriba) a 1. */
export const cropRect = (
  src: { width: number; height: number },
  out: { width: number; height: number },
  zoom = 1,
  x = 0.5,
  y = 0.5
) => {
  const ratio = out.width / out.height
  const width = Math.min(src.width, src.height * ratio) / Math.max(1, zoom)
  const height = width / ratio
  const clamp = (n: number) => Math.min(1, Math.max(0, n))
  return { x: (src.width - width) * clamp(x), y: (src.height - height) * clamp(y), width, height }
}
