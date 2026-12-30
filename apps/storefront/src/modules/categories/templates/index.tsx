import { notFound } from "next/navigation"

import { HttpTypes } from "@medusajs/types"
import { listCatalog } from "@lib/data/catalog"
import { listCategories } from "@lib/data/categories"
import { getRegion } from "@lib/data/regions"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Catalog from "@modules/store/components/catalog"

export default async function CategoryTemplate({
  category,
  countryCode,
  searchParams,
}: {
  category: HttpTypes.StoreProductCategory
  countryCode: string
  searchParams: Record<string, string | string[] | undefined>
}) {
  const region = await getRegion(countryCode)
  if (!category || !region) notFound()

  const parents = [] as HttpTypes.StoreProductCategory[]
  for (let c = category.parent_category; c; c = c.parent_category) parents.unshift(c)

  // La categoría incluye los productos de todas sus subcategorías.
  const all = await listCategories({ fields: "id,parent_category_id", limit: 200 })
  const ids = [category.id]
  for (let i = 0; i < ids.length; i++) {
    ids.push(...all.filter((c) => c.parent_category_id === ids[i]).map((c) => c.id))
  }

  return (
    <div className="content-container py-6" data-testid="category-container">
      <div className="mb-4 flex flex-row flex-wrap gap-4 text-2xl">
        {parents.map((parent) => (
          <span key={parent.id} className="text-ui-fg-subtle">
            <LocalizedClientLink className="mr-4 hover:text-ui-fg-base" href={`/categories/${parent.handle}`}>
              {parent.name}
            </LocalizedClientLink>
            /
          </span>
        ))}
        <h1 data-testid="category-page-title">{category.name}</h1>
      </div>
      {category.description && <p className="mb-6 text-base-regular">{category.description}</p>}
      <Catalog
        products={await listCatalog(region.id, { category_id: ids })}
        region={region}
        path={`/categories/${category.handle}`}
        searchParams={searchParams}
        within={[...parents, category].map((c) => c.handle)}
      />
    </div>
  )
}
