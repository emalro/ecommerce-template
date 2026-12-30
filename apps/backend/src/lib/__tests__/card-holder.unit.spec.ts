import orderPlacedCardHolder from "../../subscribers/order-placed-card-holder"

const run = jest.fn()
jest.mock("../../workflows/save-order-review", () => ({ saveOrderReviewWorkflow: () => ({ run }) }))

const place = (provider_id: string) =>
  orderPlacedCardHolder({
    event: { data: { id: "order_1" } },
    container: {
      resolve: () => ({
        graph: async () => ({ data: [{ payment_collections: [{ payments: [{ provider_id, data: { payment_id: "123" } }] }] }] }),
      }),
    },
  } as any)

describe("orderPlacedCardHolder", () => {
  beforeEach(() => {
    run.mockClear()
    global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({ card: { cardholder: { name: " APRO " } } }) })) as any
  })

  it("guarda el titular de un pago de Mercado Pago", async () => {
    await place("pp_mercadopago_ar")
    expect(run).toHaveBeenCalledWith({ input: { order_id: "order_1", action: "card_holder", card_holder: "APRO" } })
  })

  it("no consulta nada en una transferencia", async () => {
    await place("pp_system_default")
    expect(global.fetch).not.toHaveBeenCalled()
    expect(run).not.toHaveBeenCalled()
  })
})
