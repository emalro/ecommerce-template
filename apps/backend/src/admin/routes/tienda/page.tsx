import { defineRouteConfig } from "@medusajs/admin-sdk"
import { BuildingStorefront } from "@medusajs/icons"
import { Navigate } from "react-router-dom"

// Agrupa sus subpáginas en el menú.
const Page = () => <Navigate to="/tienda/campanas" replace />

export const config = defineRouteConfig({ label: "Tienda online", icon: BuildingStorefront, rank: 2 })

export default Page
