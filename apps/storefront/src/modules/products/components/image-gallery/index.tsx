"use client"

import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import { useState } from "react"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
}

const ImageGallery = ({ images }: ImageGalleryProps) => {
  const [selected, setSelected] = useState<string>()
  // Al cambiar de variante la foto elegida puede no estar: vuelve a la primera.
  const current = images.find((image) => image.id === selected) ?? images[0]

  return (
    <div className="flex flex-col-reverse gap-3 small:flex-row">
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto small:flex-col">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setSelected(image.id)}
              aria-label={`Foto ${index + 1}`}
              aria-current={image.id === current?.id}
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-base border-2 bg-photo ${
                image.id === current?.id ? "border-accent" : "border-transparent"
              }`}
            >
              {!!image.url && <Image src={image.url} alt="" fill sizes="56px" className="object-cover" />}
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-square small:aspect-auto small:h-[500px] flex-1 overflow-hidden rounded-base bg-photo">
        {!!current?.url && (
          <Image
            src={current.url}
            alt="Imagen del producto"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 600px"
            className="object-contain"
          />
        )}
      </div>
    </div>
  )
}

export default ImageGallery
