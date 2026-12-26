import { AbstractFulfillmentProviderService, MedusaError } from "@medusajs/framework/utils"
import { provinceCode } from "../../lib/correo/address"
import { agencies, CorreoError, quote } from "../../lib/correo/client"

const isBranch = (optionData: Record<string, unknown>) => optionData.id === "correo-sucursal"

class CorreoArgentinoService extends AbstractFulfillmentProviderService {
  static identifier = "correo-argentino"

  async getFulfillmentOptions() {
    return [{ id: "correo-domicilio" }, { id: "correo-sucursal" }]
  }

  async validateOption() {
    return true
  }

  async canCalculate() {
    return true
  }

  async calculatePrice(optionData: any, _data: any, context: any) {
    const price = async () => {
      const destination = context.shipping_address?.postal_code
      if (!destination) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "Falta el código postal")
      }
      try {
        return await quote(context.items, destination, isBranch(optionData) ? "S" : "D")
      } catch (error) {
        // Respaldo solo si Correo no responde; un rechazo (peso, medidas) no se disimula.
        const status = (error as CorreoError).status
        const fallback = Number(process.env.MICORREO_FALLBACK_PRICE)
        if (fallback > 0 && (!status || status >= 500)) return fallback
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED, (error as Error).message)
      }
    }
    return { calculated_amount: await price(), is_calculated_price_tax_inclusive: true }
  }

  // Lo que se guarda en el pedido; la sucursal se verifica contra la lista de Correo.
  async validateFulfillmentData(optionData: any, data: any, context: any) {
    const base = { carrier: "correo-argentino", delivery_type: isBranch(optionData) ? "S" : "D" }
    if (!isBranch(optionData)) return base

    const province = provinceCode(context.shipping_address?.province)
    const agency = province
      ? (await agencies(province)).find((a) => a.code === data?.agency_code)
      : undefined
    if (!agency) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Elegí una sucursal de Correo")
    }
    return { ...base, agency_code: agency.code, agency_name: `${agency.name} (${agency.address})` }
  }

  // El envío se carga en MiCorreo desde la página Envíos, no al preparar el pedido.
  async createFulfillment() {
    return { data: {}, labels: [] }
  }

  async cancelFulfillment() {
    return {}
  }

  async createReturnFulfillment() {
    return { data: {}, labels: [] }
  }
}

export default CorreoArgentinoService
