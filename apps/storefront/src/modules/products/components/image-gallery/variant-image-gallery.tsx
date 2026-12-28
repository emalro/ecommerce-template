"use client"

import { HttpTypes } from "@medusajs/types"
import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import ImageGallery from "."

// Todas las fotos del producto, con las de la variante elegida primero.
const sortForVariant = (product: HttpTypes.StoreProduct, variantId?: string) => {
  const variant = product.variants?.find((v) => v.id === variantId)
  const own = new Set(variant?.images?.map((i) => i.id))
  const rank = (image: HttpTypes.StoreProductImage) =>
    image.url === variant?.thumbnail ? 0 : own.has(image.id) ? 1 : 2
  return [...(product.images ?? [])].sort((a, b) => rank(a) - rank(b))
}

/**
 * Starts on the photo of the variant selected with `?v_id=`. Product pages are
 * statically rendered, so it is only applied after hydration.
 */
const VariantImageGallery = ({
  product,
}: {
  product: HttpTypes.StoreProduct
}) => {
  const searchParams = useSearchParams()
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => setIsMounted(true), [])

  const variantId = isMounted ? searchParams.get("v_id") ?? undefined : undefined
  const images = useMemo(
    () => sortForVariant(product, variantId),
    [product, variantId]
  )

  return <ImageGallery key={variantId} images={images} />
}

export default VariantImageGallery
