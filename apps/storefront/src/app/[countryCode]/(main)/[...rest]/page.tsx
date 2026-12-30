import { notFound } from "next/navigation"

/** Cualquier dirección que no exista muestra el 404 con el encabezado y el buscador de la tienda. */
export default function UnknownPage() {
  notFound()
}
