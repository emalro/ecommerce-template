import React, { Suspense } from "react"

import VariantImageGallery from "@modules/products/components/image-gallery/variant-image-gallery"
import ProductActions from "@modules/products/components/product-actions"
import ProductOnboardingCta from "@modules/products/components/product-onboarding-cta"
import ProductTabs from "@modules/products/components/product-tabs"
import RelatedProducts from "@modules/products/components/related-products"
import ProductInfo from "@modules/products/templates/product-info"
import SkeletonRelatedProducts from "@modules/skeletons/templates/skeleton-related-products"
import { notFound } from "next/navigation"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  countryCode: string
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  region,
  countryCode,
}) => {
  if (!product || !product.id) {
    return notFound()
  }

  const category = product.categories?.[0]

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
        <div className="flex flex-col gap-6 rounded-large border border-ui-border-base bg-card p-4 small:p-6">
          <div className="grid gap-8 small:grid-cols-[minmax(0,1fr)_380px] small:items-start">
            <VariantImageGallery product={product} />
            <div className="flex flex-col gap-y-5">
              <ProductInfo product={product} />
              <ProductOnboardingCta />
              <div className="rounded-large border border-ui-border-base p-4">
                <ProductActions product={product} region={region} />
              </div>
            </div>
          </div>
          <div className="border-t border-ui-border-base pt-5">
            {product.description && (
              <>
                <h2 className="mb-2 text-xl">Descripción</h2>
                <p
                  className="mb-5 max-w-[65ch] whitespace-pre-line text-ui-fg-subtle"
                  data-testid="product-description"
                >
                  {product.description}
                </p>
              </>
            )}
            <ProductTabs product={product} />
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
