import { ChevronDownMini } from "@medusajs/icons"
import { getStoreConfig } from "@lib/data/store"
import { listCategories } from "@lib/data/categories";
import { listCollections } from "@lib/data/collections";
import { Text, clx } from "@modules/common/components/ui";

import LocalizedClientLink from "@modules/common/components/localized-client-link";
import DeveloperCredit from "@modules/layout/components/developer-credit";

export default async function Footer() {
  const { name, email, whatsapp, showAbout, showFaq } = await getStoreConfig()
  const [{ collections }, productCategories] = await Promise.all([
    listCollections({ fields: "id,handle,title" }),
    listCategories({
      fields:
        "id,name,handle,parent_category_id,category_children.id,category_children.name,category_children.handle",
    }),
  ]);

  return (
    <footer className="border-t border-ui-border-base w-full">
      <div className="content-container flex flex-col w-full">
        <div className="flex flex-col gap-y-6 xsmall:flex-row items-start justify-between py-16">
          <div>
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus text-ui-fg-subtle hover:text-ui-fg-base uppercase"
            >
              {name}
            </LocalizedClientLink>
            {email && (
              <a href={`mailto:${email}`} className="block mt-2 txt-small">
                {email}
              </a>
            )}
            {whatsapp && (
              <a
                href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="block mt-2 txt-small"
              >
                WhatsApp
              </a>
            )}
          </div>
          <div className="text-small-regular gap-10 md:gap-x-16 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4">
            {productCategories && productCategories?.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus txt-ui-fg-base">
                  Categorías
                </span>
                <ul
                  className="grid grid-cols-1 gap-2"
                  data-testid="footer-categories"
                >
                  {productCategories
                    .filter((c) => !c.parent_category_id)
                    .map((c) => (
                      <li className="text-ui-fg-subtle txt-small" key={c.id}>
                        {c.category_children?.length ? (
                          <details className="group">
                            <summary className="flex cursor-pointer list-none items-center gap-1 txt-small-plus hover:text-ui-fg-base [&::-webkit-details-marker]:hidden">
                              {c.name}
                              <ChevronDownMini className="group-open:rotate-180" />
                            </summary>
                            <ul className="ml-3 mt-2 grid grid-cols-1 gap-2">
                              {[{ ...c, name: "Ver todo" }, ...c.category_children].map((child) => (
                                <li key={child.id}>
                                  <LocalizedClientLink
                                    className="hover:text-ui-fg-base"
                                    href={`/categories/${child.handle}`}
                                    data-testid="category-link"
                                  >
                                    {child.name}
                                  </LocalizedClientLink>
                                </li>
                              ))}
                            </ul>
                          </details>
                        ) : (
                          <LocalizedClientLink
                            className="hover:text-ui-fg-base"
                            href={`/categories/${c.handle}`}
                            data-testid="category-link"
                          >
                            {c.name}
                          </LocalizedClientLink>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            )}
            {collections && collections.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus txt-ui-fg-base">
                  Colecciones
                </span>
                <ul
                  className={clx(
                    "grid grid-cols-1 gap-2 text-ui-fg-subtle txt-small",
                    {
                      "grid-cols-2": (collections?.length || 0) > 3,
                    }
                  )}
                >
                  {collections?.slice(0, 6).map((c) => (
                    <li key={c.id}>
                      <LocalizedClientLink
                        className="hover:text-ui-fg-base"
                        href={`/collections/${c.handle}`}
                      >
                        {c.title}
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-col gap-y-2">
              <span className="txt-small-plus txt-ui-fg-base">
                Atención al cliente
              </span>
              <ul className="grid grid-cols-1 gap-y-2 text-ui-fg-subtle txt-small">
                {showAbout && (
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/quienes-somos"
                    >
                      Quiénes somos
                    </LocalizedClientLink>
                  </li>
                )}
                {showFaq && (
                  <li>
                    <LocalizedClientLink
                      className="hover:text-ui-fg-base"
                      href="/preguntas-frecuentes"
                    >
                      Preguntas frecuentes
                    </LocalizedClientLink>
                  </li>
                )}
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/shipping"
                  >
                    Información de envíos
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/returns"
                  >
                    Política de devoluciones
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/terms"
                  >
                    Términos y condiciones
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/privacy"
                  >
                    Política de privacidad
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/contact"
                  >
                    Contacto
                  </LocalizedClientLink>
                </li>
                <li>
                  <LocalizedClientLink
                    className="hover:text-ui-fg-base"
                    href="/search"
                  >
                    Buscar
                  </LocalizedClientLink>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <div className="flex w-full mb-16 justify-between text-ui-fg-muted">
          <Text className="txt-compact-small">
            © {new Date().getFullYear()} {name}. Todos los derechos reservados.
          </Text>
          <DeveloperCredit />
        </div>
      </div>
    </footer>
  );
}
