import React, { Suspense } from "react"

import VariantImageGallery from "@modules/products/components/image-gallery/variant-image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductDetails from "@modules/products/components/product-details"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { getStoreConfig } from "@lib/data/store"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate = async ({
  product,
  region,
  countryCode,
}: ProductTemplateProps) => {
  if (!product || !product.id) {
    return notFound()
  }

  const category = product.categories?.[0]
  const { installments, freeShippingFrom, sizeGuide } = await getStoreConfig()
  const hasSizes = product.options?.some((o) => o.title === "Talle" && (o.values?.length ?? 0) > 1)

  return (
    <>
      <div className="content-container py-4" data-testid="product-container">
        <nav aria-label="Ruta" className="mb-3 txt-small text-ui-fg-subtle">
          <LocalizedClientLink href="/">Inicio</LocalizedClientLink>
          {category && (
            <>
              {" / "}
              <LocalizedClientLink href={`/categories/${category.handle}`}>
                {category.name}
              </LocalizedClientLink>
            </>
          )}
          {" / "}
          {product.title}
        </nav>
        <div className="grid grid-cols-1 gap-8 rounded-large border border-ui-border-base bg-card p-4 small:p-6 small:grid-cols-[minmax(0,1fr)_380px] small:items-start">
          <div className="min-w-0">
            <VariantImageGallery product={product} />
          </div>
          <div className="flex flex-col gap-y-5 rounded-large border border-ui-border-base p-4 small:col-start-2 small:row-start-1 small:row-span-2">
            <ProductInfo product={product} />
            <ProductOnboardingCta />
            <ProductActions
              product={product}
              region={region}
              perks={{ installments, freeShippingFrom }}
              sizeGuide={hasSizes && sizeGuide.length > 1}
            />
          </div>
          <div className="min-w-0 border-t border-ui-border-base pt-6">
            <ProductDetails product={product} sizeGuide={hasSizes ? sizeGuide : []} />
          </div>
        </div>
      </div>
      <div className="content-container my-10" data-testid="related-products-container">
        <Suspense fallback={<SkeletonRelatedProducts />}>
          <RelatedProducts product={product} countryCode={countryCode} />
        </Suspense>
      </div>
    </>
  )
}

export default ProductTemplate
