import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

type ProductDetailsProps = {
  product: HttpTypes.StoreProduct
  sizeGuide: string[][]
}

const ProductDetails = ({ product, sizeGuide }: ProductDetailsProps) => {
  // Solo lo que está cargado: una fila vacía no informa nada.
  const specs = [
    ["Marca", product.collection?.title],
    ["Categoría", product.categories?.map((c) => c.name).join(", ")],
    ...(product.options ?? []).map((o) => [o.title, o.values?.map((v) => v.value).join(", ")]),
    ["Material", product.material],
    ["Tipo", product.type?.value],
    ["Peso", product.weight ? `${product.weight} g` : ""],
    [
      "Medidas",
      product.length && product.width && product.height
        ? `${product.length} x ${product.width} x ${product.height} cm`
        : "",
    ],
  ].filter(([, value]) => value)

  return (
    <div className="flex flex-col gap-8">
      {specs.length > 0 && (
        <section>
          <h2 className="mb-3 text-xl">Características</h2>
          <dl className="max-w-[65ch] overflow-hidden rounded-base border border-ui-border-base txt-medium">
            {specs.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[140px_1fr] gap-3 px-3 py-2 odd:bg-ui-bg-subtle">
                <dt className="font-semibold">{label}</dt>
                <dd className="text-ui-fg-subtle">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {product.description && (
        <section>
          <h2 className="mb-2 text-xl">Descripción</h2>
          <p
            className="max-w-[65ch] whitespace-pre-line text-ui-fg-subtle"
            data-testid="product-description"
          >
            {product.description}
          </p>
        </section>
      )}
      {sizeGuide.length > 1 && (
        <section id="guia-de-talles" className="scroll-mt-32" data-testid="size-guide">
          <h2 className="mb-2 text-xl">Guía de talles</h2>
          <div className="overflow-x-auto">
            <table className="text-left txt-medium">
              <thead>
                <tr>
                  {sizeGuide[0].map((cell, i) => (
                    <th key={i} scope="col" className="border-b border-ui-border-base py-2 pr-8">
                      {cell}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizeGuide.slice(1).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="border-b border-ui-border-base py-2 pr-8">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section>
        <h2 className="mb-2 text-xl">Envíos y devoluciones</h2>
        <ul className="flex flex-col gap-2 text-ui-fg-subtle">
          <li>
            Costos y plazos en{" "}
            <LocalizedClientLink href="/shipping" className="text-ui-fg-interactive">
              información de envíos
            </LocalizedClientLink>
            .
          </li>
          <li>
            Cambios y devoluciones según la{" "}
            <LocalizedClientLink href="/returns" className="text-ui-fg-interactive">
              política de devoluciones
            </LocalizedClientLink>
            .
          </li>
        </ul>
      </section>
    </div>
  )
}

export default ProductDetails
