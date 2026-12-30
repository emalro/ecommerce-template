import { AbstractPaymentProvider, PaymentActions } from "@medusajs/framework/utils"

// Efectivo en el local: no habla con nadie. Queda autorizado hasta que el vendedor confirma el cobro.
export default class CashPaymentProvider extends AbstractPaymentProvider {
  static identifier = "cash"

  constructor(container: Record<string, unknown>, config: Record<string, unknown>) {
    super(container, config)
  }

  async initiatePayment() {
    return { id: crypto.randomUUID(), data: {} }
  }
  async authorizePayment() {
    return { status: "authorized" as const, data: {} }
  }
  async getPaymentStatus() {
    return { status: "authorized" as const }
  }
  async retrievePayment() {
    return {}
  }
  async updatePayment() {
    return { data: {} }
  }
  async deletePayment() {
    return { data: {} }
  }
  async capturePayment() {
    return { data: {} }
  }
  async refundPayment() {
    return { data: {} }
  }
  async cancelPayment() {
    return { data: {} }
  }
  async getWebhookActionAndData() {
    return { action: PaymentActions.NOT_SUPPORTED }
  }
}
