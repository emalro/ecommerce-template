import { Module } from "@medusajs/framework/utils"
import ChargebackModuleService from "./service"

export const CHARGEBACK_MODULE = "chargeback"

export default Module(CHARGEBACK_MODULE, { service: ChargebackModuleService })
