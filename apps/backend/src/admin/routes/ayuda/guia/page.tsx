import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Button, Container, Heading, Text } from "@medusajs/ui"
import { Link } from "react-router-dom"

const GROUPS = [
  {
    title: "Todos los días",
    hint: "En este orden, desde Pendientes.",
    tasks: [
      {
        title: "Confirmar los cobros por transferencia",
        steps: ["Buscá la transferencia en tu banco y compará el monto.", "En Pendientes, tocá Confirmar cobro en el pedido."],
        action: "Ir a Pendientes",
        to: "/pendientes",
      },
      {
        title: "Revisar pedidos con riesgo",
        steps: ["Abrí el pedido y leé el motivo del aviso.", "Si está todo bien, aprobalo. Si no, cancelalo."],
        action: "Ir a Para revisar",
        to: "/riesgo",
      },
      {
        title: "Preparar y despachar",
        steps: ["Armá el paquete y tocá Marcar preparado.", "Despachalo y cargá el número de seguimiento en el pedido."],
        action: "Ir a Pendientes",
        to: "/pendientes",
      },
      {
        title: "Entregar un retiro en el local",
        steps: ["Si paga en efectivo, cobrá y tocá Confirmar cobro.", "Imprimí el recibo, hacelo firmar y subilo al pedido.", "Marcá el pedido como entregado."],
        action: "Ir a Pendientes",
        to: "/pendientes",
      },
    ],
  },
  {
    title: "Cuando pasa algo",
    hint: "",
    tasks: [
      {
        title: "Me piden arrepentirse de una compra",
        steps: ["Buscá la solicitud y el pedido.", "Coordiná la devolución y registrá el reembolso en el pedido."],
        action: "Ir a Arrepentimientos",
        to: "/withdrawals",
      },
      {
        title: "Llega un contracargo",
        steps: ["Cargá el caso con los datos del aviso de Mercado Pago.", "Revisá el expediente, imprimilo y adjuntá los PDF."],
        action: "Ir a Contracargos",
        to: "/contracargos",
      },
    ],
  },
  {
    title: "La tienda",
    hint: "",
    tasks: [
      {
        title: "Cargar productos",
        steps: ["De a uno desde Productos, o muchos juntos con Carga masiva."],
        action: "Ir a Productos",
        to: "/products",
      },
      {
        title: "Cambiar precios en bloque",
        steps: ["Filtrá por categoría o marca.", "Revisá la vista previa antes de aplicar."],
        action: "Ir a Actualizar precios",
        to: "/precios",
      },
      {
        title: "Armar una campaña o promo",
        steps: ["Creá la campaña con imagen, fechas y productos.", "Entra y sale sola según las fechas."],
        action: "Ir a Banners y promos",
        to: "/tienda/campanas",
      },
    ],
  },
]

const GuidePage = () => (
  <div className="flex flex-col gap-3">
    <Container className="px-6 py-4">
      <Heading level="h1">Guía de uso</Heading>
      <Text className="text-ui-fg-subtle">Cómo hacer cada tarea. Tocá una para ver los pasos.</Text>
    </Container>
    {GROUPS.map((group) => (
      <Container key={group.title} className="divide-y p-0">
        <div className="px-6 py-4">
          <Heading level="h2">{group.title}</Heading>
          {group.hint && <Text size="small" className="text-ui-fg-subtle">{group.hint}</Text>}
        </div>
        {group.tasks.map((task) => (
          <details key={task.title} className="group">
            <summary className="txt-compact-medium-plus flex min-h-12 cursor-pointer items-center justify-between gap-3 px-6 py-3">
              {task.title}
              <span aria-hidden className="text-ui-fg-muted group-open:rotate-45">+</span>
            </summary>
            <div className="flex flex-col items-start gap-3 px-6 pb-4">
              <ol className="txt-small list-decimal pl-5 leading-7">
                {task.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <Button size="small" variant="secondary" asChild>
                <Link to={task.to}>{task.action}</Link>
              </Button>
            </div>
          </details>
        ))}
      </Container>
    ))}
  </div>
)

export const config = defineRouteConfig({ label: "Guía de uso", rank: 0 })

export default GuidePage
