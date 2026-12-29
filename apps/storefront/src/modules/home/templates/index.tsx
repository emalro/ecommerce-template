import { listCampaigns } from "@lib/data/campaigns"
import { listCategories } from "@lib/data/categories"
import { listTemporaryOffers, listOffers } from "@lib/data/offers"
import { listProducts } from "@lib/data/products"
import { getStoreConfig } from "@lib/data/store"
import { ArrowUturnLeft, CreditCard, CurrencyDollar, TruckFast, XCircle } from "@medusajs/icons"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Carousel from "@modules/home/components/carousel"
import TemporaryOffers from "@modules/home/components/temporary-offers"
import Panel from "@modules/home/components/panel"
import ProductPreview from "@modules/products/components/product-preview"
import Thumbnail from "@modules/products/components/thumbnail"
import { Fragment } from "react"

const grid = "grid grid-cols-2 small:grid-cols-5 gap-3"

export default async function HomeTemplate({ region }: { region: HttpTypes.StoreRegion }) {
  const { hero, heroButton, homeLayout } = await getStoreConfig()
  const [campaigns, offers, temporaryLists, categories] = await Promise.all([
    listCampaigns(),
    listOffers(region.id),
    listTemporaryOffers(),
    listCategories({ fields: "id,name,handle,parent_category_id" }),
  ])
  // La portada de los ajustes es la más estable: va siempre al final del carrusel.
  const banners = [
    ...campaigns.map((c) => ({
        title: c.title,
        text: c.text ?? "",
        image: c.image ?? "",
        imageMobile: c.image_mobile ?? undefined,
        link: c.price_list_id || c.category_id ? `/campaigns/${c.id}` : c.link || "/store",
        button: c.button_text ?? undefined,
        endsAt: (c.show_countdown && c.ends_at) || undefined,
      })),
    hero,
  ]
  const rows = await Promise.all(
    categories
      .filter((c) => !c.parent_category_id)
      .map(async (category) => {
        const { response } = await listProducts({
          regionId: region.id,
          queryParams: { category_id: [category.id], limit: 5 },
        })
        return { category, products: response.products }
      })
  )
  const withProducts = rows.filter((row) => row.products.length)
  const temporary = offers.flatMap((product) => {
    const endsAt = product.variants
      ?.map((v) => temporaryLists.get(v.calculated_price?.calculated_price?.price_list_id ?? ""))
      .find(Boolean)
    return endsAt ? [{ product, endsAt }] : []
  })
  temporary.sort((a, b) => a.endsAt.localeCompare(b.endsAt))
  const moreOffers = offers.filter((p) => !temporary.some((d) => d.product.id === p.id))

  // La primera tiene que quedar siempre a la vista: es el botón que exige la Disposición 954/2025.
  const info = [
    { title: "Botón de arrepentimiento", text: "Cancelá tu compra dentro de los 10 días.", icon: XCircle, href: "/arrepentimiento" },
    { title: "Medios de pago", text: "Pagá con Mercado Pago o transferencia.", icon: CreditCard, href: "/terms" },
    { title: "Ofertas", text: "Productos con descuento.", icon: CurrencyDollar, href: "/offers" },
    { title: "Envíos a todo el país", text: "Por Correo Argentino, a domicilio o sucursal.", icon: TruckFast, href: "/shipping" },
    { title: "Devolución", text: "Cómo devolver tu compra.", icon: ArrowUturnLeft, href: "/returns" },
  ]

  const sections = {
    temporary: temporary.length > 0 && (
      <TemporaryOffers
        items={temporary.map(({ product, endsAt }) => ({
          id: product.id,
          endsAt,
          card: <ProductPreview product={product} region={region} />,
        }))}
      />
    ),
    offers: moreOffers.length > 0 && (
      <Panel title="Ofertas" href="/offers" link="Ver todas las ofertas">
        <div className={grid}>
          {moreOffers.slice(0, 5).map((product) => (
            <ProductPreview key={product.id} product={product} region={region} />
          ))}
        </div>
      </Panel>
    ),
    categories: withProducts.length > 0 && (
      <Panel title="Categorías" href="/store" link="Ver todos los productos">
        <ul className="grid grid-cols-2 small:grid-cols-4 gap-3">
          {withProducts.map(({ category, products }) => (
            <li key={category.id}>
              <LocalizedClientLink
                href={`/categories/${category.handle}`}
                className="flex items-center gap-3 overflow-hidden rounded-base border border-ui-border-base"
              >
                {/* La foto del primer producto representa a la categoría. */}
                <span className="w-12 small:w-24 shrink-0">
                  <Thumbnail thumbnail={products[0].thumbnail} size="square" className="!rounded-none !p-0 !shadow-none" />
                </span>
                <span className="min-w-0 truncate txt-small small:text-base font-semibold text-ui-fg-base">{category.name}</span>
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </Panel>
    ),
    rows: withProducts.slice(0, 3).map(({ category, products }) => (
      <Panel
        key={category.id}
        title={category.name}
        href={`/categories/${category.handle}`}
        link="Ver todo"
      >
        <div className={grid}>
          {products.map((product) => (
            <ProductPreview key={product.id} product={product} region={region} />
          ))}
        </div>
      </Panel>
    )),
  }

  return (
    <>
      <h1 className="sr-only">{banners[0].title}</h1>
      <Carousel banners={banners} button={heroButton} />

      <div className="content-container flex flex-col gap-4 pb-6">
        <ul className="relative -mt-4 small:-mt-24 flex small:grid small:grid-cols-5 gap-3 overflow-x-auto no-scrollbar">
          {info.map(({ title, text, icon: Icon, href }) => (
            <li key={title} className="shrink-0 w-[170px] small:w-auto">
              <LocalizedClientLink
                href={href}
                className="flex h-full flex-col gap-3 rounded-large border border-ui-border-base bg-card p-4"
              >
                <strong className="txt-medium-plus">{title}</strong>
                <span className="flex h-16 w-16 self-center items-center justify-center rounded-circle bg-photo text-accent-link">
                  <Icon className="h-8 w-8" />
                </span>
                <span className="txt-small text-center text-ui-fg-subtle">{text}</span>
              </LocalizedClientLink>
            </li>
          ))}
        </ul>

        {homeLayout
          .filter((section) => section.visible)
          .map((section) => (
            <Fragment key={section.id}>{sections[section.id]}</Fragment>
          ))}
      </div>
    </>
  )
}
