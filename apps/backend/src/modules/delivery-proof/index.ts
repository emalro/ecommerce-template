import { Module } from "@medusajs/framework/utils"
import DeliveryProofModuleService from "./service"

export const DELIVERY_PROOF_MODULE = "delivery_proof"

export default Module(DELIVERY_PROOF_MODULE, { service: DeliveryProofModuleService })
