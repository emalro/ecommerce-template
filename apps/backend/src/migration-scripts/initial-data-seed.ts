import { MedusaContainer } from "@medusajs/framework";
import demoCatalog from "../scripts/demo-catalog";
import demoShowcase from "../scripts/demo-showcase";
import { DEFAULT_REGION_STORE_POLICIES } from "../lib/region-store-policies";
import {
  ContainerRegistrationKeys,
  ModuleRegistrationName,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createCollectionsWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
} from "@medusajs/medusa/core-flows";

export default async function initial_data_seed({
  container,
}: {
  container: MedusaContainer;
}) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  const fulfillmentModuleService = container.resolve(
    ModuleRegistrationName.FULFILLMENT
  );

  // Sin SEED_DEMO=true solo se carga la configuración de Argentina (lo seguro para producción).
  const demo = process.env.SEED_DEMO === "true";

  // Datos de la tienda ficticia: cambiar por los del cliente.
  const IMAGES_URL = `${process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"}/static`;
  const ars = (amount: number) => [{ amount, currency_code: "ars" }];

  logger.info("Seeding store data...");
  const {
    result: [defaultSalesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: {
      salesChannelsData: [
        {
          name: "Default Sales Channel",
          description: "Tienda online",
        },
      ],
    },
  });

  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [
        {
          title: "Default Publishable API Key",
          type: "publishable",
          created_by: "",
        },
      ],
    },
  });

  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: {
      id: publishableApiKey.id,
      add: [defaultSalesChannel.id],
    },
  });

  const {
    result: [store],
  } = await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: demo ? "Nimbo" : "Mi tienda",
          supported_currencies: [{ currency_code: "ars", is_default: true, is_tax_inclusive: true }],
          default_sales_channel_id: defaultSalesChannel.id,
        },
      ],
    },
  });

  logger.info("Seeding region data...");
  const { result: regionResult } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Argentina",
          currency_code: "ars",
          countries: ["ar"],
          is_tax_inclusive: true,
          payment_providers: [
            ...(demo ? ["pp_system_default"] : []),
            ...(process.env.MERCADOPAGO_ACCESS_TOKEN ? ["pp_mercadopago_ar"] : []),
          ],
          metadata: {
            ...DEFAULT_REGION_STORE_POLICIES,
            // Datos para transferir: se editan en Settings > Regions > Metadata.
            ...(demo && {
              store_name: "Nimbo",
              hero_subtitle: "Tienda de demostración",
              hero_image: "/portada.jpg",
              contact_email: "ventas@nimbo.example",
              contact_whatsapp: "+54 9 11 0000-0000",
              transfer_alias: "nimbo.demo.alias",
              transfer_cbu: "0000000000000000000000",
              transfer_holder: "Nimbo (tienda de demostración)",
            }),
          },
        },
      ],
    },
  });
  const region = regionResult[0];
  logger.info("Finished seeding regions.");

  logger.info("Seeding tax regions...");
  await createTaxRegionsWorkflow(container).run({
    input: [
      {
        country_code: "ar",
        provider_id: "tp_system",
        default_tax_rate: { name: "IVA", code: "iva21", rate: 21 },
      },
    ],
  });
  logger.info("Finished seeding tax regions.");

  logger.info("Seeding stock location data...");
  const { result: stockLocationResult } = await createStockLocationsWorkflow(
    container
  ).run({
    input: {
      locations: [
        {
          name: "Depósito Central",
          address: {
            city: "Buenos Aires",
            country_code: "AR",
            address_1: "",
          },
        },
      ],
    },
  });
  const stockLocation = stockLocationResult[0];

  await link.create({
    [Modules.STOCK_LOCATION]: {
      stock_location_id: stockLocation.id,
    },
    [Modules.FULFILLMENT]: {
      fulfillment_provider_id: "manual_manual",
    },
  });

  logger.info("Seeding fulfillment data...");
  // This is created by a migration script in core.
  const { data: shippingProfileResult } = await query.graph({
    entity: "shipping_profile",
    fields: ["id"],
  });
  const shippingProfile = shippingProfileResult[0];

  const fulfillmentSet = await fulfillmentModuleService.createFulfillmentSets({
    name: "Envíos Argentina",
    type: "shipping",
    service_zones: [
      {
        name: "Argentina",
        geo_zones: [{ country_code: "ar", type: "country" }],
      },
    ],
  });

  await link.create({
    [Modules.STOCK_LOCATION]: {
      stock_location_id: stockLocation.id,
    },
    [Modules.FULFILLMENT]: {
      fulfillment_set_id: fulfillmentSet.id,
    },
  });

  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: {
      id: stockLocation.id,
      add: [defaultSalesChannel.id],
    },
  });

  if (!demo) {
    logger.info("Skipping demo data (set SEED_DEMO=true to load it).");
    return;
  }

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Envío estándar",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Estándar",
          description: "Llega en 3 a 6 días hábiles.",
          code: "standard",
        },
        prices: [
          { currency_code: "ars", amount: 6000 },
          { region_id: region.id, amount: 6000 },
        ],
        rules: [
          {
            attribute: "enabled_in_store",
            value: "true",
            operator: "eq",
          },
          {
            attribute: "is_return",
            value: "false",
            operator: "eq",
          },
        ],
      },
      {
        name: "Envío express",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: fulfillmentSet.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        type: {
          label: "Express",
          description: "Llega en 24 a 48 horas.",
          code: "express",
        },
        prices: [
          { currency_code: "ars", amount: 11000 },
          { region_id: region.id, amount: 11000 },
        ],
        rules: [
          {
            attribute: "enabled_in_store",
            value: "true",
            operator: "eq",
          },
          {
            attribute: "is_return",
            value: "false",
            operator: "eq",
          },
        ],
      },
    ],
  });
  logger.info("Finished seeding fulfillment data.");

  logger.info("Finished seeding stock location data.");

  logger.info("Seeding product data...");

  const {
    result: [featured],
  } = await createCollectionsWorkflow(container).run({
    input: { collections: [{ title: "Destacados", handle: "destacados" }] },
  });

  const catalog = [
    { title: "Remera básica", handle: "remera-basica", image: "remera", category: "Remeras", price: 18000, weight: 250, size: [30, 4, 22], sizes: ["S", "M", "L", "XL"], colors: ["Negro", "Blanco"] },
    { title: "Buzo canguro", handle: "buzo-canguro", image: "buzo", category: "Buzos", price: 42000, weight: 700, size: [35, 10, 28], sizes: ["S", "M", "L", "XL"], colors: ["Azul"] },
    { title: "Pantalón jogger", handle: "pantalon-jogger", image: "pantalon", category: "Pantalones", price: 35000, weight: 500, size: [32, 6, 25], sizes: ["S", "M", "L", "XL"], colors: ["Azul"] },
    { title: "Gorra clásica", handle: "gorra-clasica", image: "gorra", category: "Accesorios", price: 12000, weight: 120, size: [20, 12, 16], sizes: ["Único"], colors: ["Negro", "Azul"] },
  ];

  const { result: categories } = await createProductCategoriesWorkflow(container).run({
    input: {
      product_categories: catalog.map((p) => ({ name: p.category, is_active: true })),
    },
  });

  const { result: options } = await createProductOptionsWorkflow(container).run({
    input: {
      product_options: [
        { title: "Talle", values: ["S", "M", "L", "XL", "Único"] },
        { title: "Color", values: ["Negro", "Blanco", "Azul"] },
      ],
    },
  });

  await createProductsWorkflow(container).run({
    input: {
      products: catalog.map((p) => ({
        title: p.title,
        handle: p.handle,
        description: `${p.title} de la tienda de demostración Nimbo.`,
        category_ids: [categories.find((c) => c.name === p.category)!.id],
        weight: p.weight, // gramos
        // cm: largo, alto, ancho; hacen falta para cotizar envíos
        length: p.size[0],
        height: p.size[1],
        width: p.size[2],
        collection_id: featured.id,
        status: ProductStatus.PUBLISHED,
        shipping_profile_id: shippingProfile.id,
        thumbnail: `${IMAGES_URL}/${p.image}.png`,
        images: [{ url: `${IMAGES_URL}/${p.image}.png` }],
        // solo los talles y colores que este producto vende
        options: options.map((o) => ({
          id: o.id,
          value_ids: o.values
            .filter((v) => (o.title === "Talle" ? p.sizes : p.colors).includes(v.value))
            .map((v) => v.id),
        })),
        variants: p.sizes.flatMap((size) =>
          p.colors.map((color) => ({
            title: `${size} / ${color}`,
            // Correo cotiza con las medidas de la variante
            weight: p.weight,
            length: p.size[0],
            height: p.size[1],
            width: p.size[2],
            sku: `${p.handle}-${size}-${color}`.toUpperCase(),
            options: { Talle: size, Color: color },
            prices: ars(p.price),
          }))
        ),
        sales_channels: [{ id: defaultSalesChannel.id }],
      })),
    },
  });
  logger.info("Finished seeding product data.");

  logger.info("Seeding inventory levels.");

  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id"],
  });

  await createInventoryLevelsWorkflow(container).run({
    input: {
      inventory_levels: inventoryItems.map((item) => ({
        location_id: stockLocation.id,
        stocked_quantity: 100,
        inventory_item_id: item.id,
      })),
    },
  });

  logger.info("Finished seeding inventory levels data.");

  await demoCatalog({ container });
  await demoShowcase({ container });
}
