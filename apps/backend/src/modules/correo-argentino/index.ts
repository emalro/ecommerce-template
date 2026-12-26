import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import CorreoArgentinoService from "./service"

export default ModuleProvider(Modules.FULFILLMENT, { services: [CorreoArgentinoService] })
