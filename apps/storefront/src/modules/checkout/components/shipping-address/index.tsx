import { PROVINCES, splitStreet } from "@lib/util/address"
import { HttpTypes } from "@medusajs/types"
import NativeSelect from "@modules/common/components/native-select"
import { Container } from "@modules/common/components/ui"
import Checkbox from "@modules/common/components/checkbox"
import Input from "@modules/common/components/input"
import { checkoutRules } from "@lib/util/checkout-rules"
import { mapKeys } from "lodash"
import React, { useEffect, useMemo, useState } from "react"
import AddressSelect from "../address-select"
import CountrySelect from "../country-select"

const addressFields = (
  address?: HttpTypes.StoreCartAddress | null,
  dni = ""
) => ({
  "shipping_address.first_name": address?.first_name || "",
  "shipping_address.last_name": address?.last_name || "",
  "shipping_address.street_name": splitStreet(address).street,
  "shipping_address.street_number": splitStreet(address).number,
  "shipping_address.floor": String(address?.metadata?.floor ?? ""),
  "shipping_address.apartment": String(address?.metadata?.apartment ?? ""),
  "shipping_address.company": address?.company || "",
  "shipping_address.postal_code": address?.postal_code || "",
  "shipping_address.city": address?.city || "",
  "shipping_address.country_code": address?.country_code || "",
  "shipping_address.province": address?.province || "",
  "shipping_address.phone": address?.phone || "",
  "shipping_address.dni": String(address?.metadata?.dni ?? dni),
})

const ShippingAddress = ({
  customer,
  cart,
  checked,
  onChange,
}: {
  customer: HttpTypes.StoreCustomer | null
  cart: HttpTypes.StoreCart | null
  checked: boolean
  onChange: () => void
}) => {
  const rules = checkoutRules(cart)
  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  // check if customer has saved addresses that are in the current region
  const addressesInRegion = useMemo(
    () =>
      customer?.addresses.filter(
        (a) => a.country_code && countriesInRegion?.includes(a.country_code)
      ),
    [customer?.addresses, countriesInRegion]
  )

  // Con sesión iniciada y un carrito sin dirección, arranca con la principal.
  const [formData, setFormData] = useState<Record<string, string>>(() => {
    const main =
      addressesInRegion?.find((a) => a.is_default_shipping) ??
      addressesInRegion?.[0]
    const address = cart?.shipping_address?.address_1
      ? cart.shipping_address
      : ((main as HttpTypes.StoreCartAddress | undefined) ?? cart?.shipping_address)

    return {
      ...addressFields(address),
      email: cart?.email || customer?.email || "",
    }
  })

  const setFormAddress = (
    address?: HttpTypes.StoreCartAddress,
    email?: string
  ) => {
    if (address) {
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        // las direcciones guardadas no traen DNI: no pisar el que ya se escribió
        ...addressFields(address, prevState["shipping_address.dni"]),
      }))
    }

    if (email) {
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        email: email,
      }))
    }
  }

  useEffect(() => {
    // Ensure cart is not null and has a shipping_address before setting form data
    if (cart?.shipping_address?.address_1) {
      setFormAddress(cart?.shipping_address, cart?.email)
    }

    if (cart && !cart.email && customer?.email) {
      setFormAddress(undefined, customer.email)
    }
  }, [cart]) // Add cart as a dependency

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLInputElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  return (
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        <Container className="mb-6 flex flex-col gap-y-4 p-5">
          <p className="text-small-regular">
            {`Hola ${customer.first_name}, ¿querés usar una de tus direcciones guardadas?`}
          </p>
          <AddressSelect
            addresses={customer.addresses}
            addressInput={
              {
                ...mapKeys(formData, (_, key) =>
                  key.replace("shipping_address.", "")
                ),
                address_1: `${formData["shipping_address.street_name"]} ${formData["shipping_address.street_number"]}`,
              } as unknown as HttpTypes.StoreCartAddress
            }
            onSelect={setFormAddress}
          />
        </Container>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Nombre"
          name="shipping_address.first_name"
          autoComplete="given-name"
          value={formData["shipping_address.first_name"]}
          onChange={handleChange}
          required
          data-testid="shipping-first-name-input"
        />
        <Input
          label="Apellido"
          name="shipping_address.last_name"
          autoComplete="family-name"
          value={formData["shipping_address.last_name"]}
          onChange={handleChange}
          required
          data-testid="shipping-last-name-input"
        />
        <Input
          label="Calle"
          name="shipping_address.street_name"
          autoComplete="address-line1"
          required
          value={formData["shipping_address.street_name"]}
          onChange={handleChange}
          data-testid="shipping-street-name-input"
        />
        <Input
          label="Número"
          name="shipping_address.street_number"
          required
          pattern="[0-9]+[A-Za-z]?"
          title="Solo la altura, por ejemplo 1234."
          value={formData["shipping_address.street_number"]}
          onChange={handleChange}
          data-testid="shipping-street-number-input"
        />
        <Input
          label="Piso"
          name="shipping_address.floor"
          maxLength={3}
          value={formData["shipping_address.floor"]}
          onChange={handleChange}
          data-testid="shipping-floor-input"
        />
        <Input
          label="Departamento"
          name="shipping_address.apartment"
          maxLength={3}
          value={formData["shipping_address.apartment"]}
          onChange={handleChange}
          data-testid="shipping-apartment-input"
        />
        <Input
          label="Código postal"
          name="shipping_address.postal_code"
          autoComplete="postal-code"
          value={formData["shipping_address.postal_code"]}
          onChange={handleChange}
          required
          data-testid="shipping-postal-code-input"
        />
        <Input
          label="Ciudad"
          name="shipping_address.city"
          autoComplete="address-level2"
          value={formData["shipping_address.city"]}
          onChange={handleChange}
          required
          data-testid="shipping-city-input"
        />
        <CountrySelect
          name="shipping_address.country_code"
          autoComplete="country"
          region={cart?.region}
          value={formData["shipping_address.country_code"]}
          onChange={handleChange}
          required
          data-testid="shipping-country-select"
        />
        <NativeSelect
          name="shipping_address.province"
          autoComplete="address-level1"
          placeholder="Provincia"
          value={formData["shipping_address.province"]}
          onChange={handleChange}
          required
          data-testid="shipping-province-select"
        >
          {PROVINCES.map((province) => (
            <option key={province} value={province}>
              {province}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="my-8">
        <Checkbox
          label="La dirección de facturación es la misma que la de envío"
          name="same_as_billing"
          checked={checked}
          onChange={onChange}
          data-testid="billing-address-checkbox"
        />
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <Input
          label="Email"
          name="email"
          type="email"
          title="Ingresá un email válido."
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          required
          data-testid="shipping-email-input"
        />
        <Input
          label={rules.phone ? "Teléfono" : "Teléfono (opcional)"}
          name="shipping_address.phone"
          type="tel"
          required={rules.phone}
          minLength={8}
          title="Ingresá el teléfono con código de área."
          autoComplete="tel"
          value={formData["shipping_address.phone"]}
          onChange={handleChange}
          data-testid="shipping-phone-input"
        />
        <Input
          label={rules.dni ? "DNI" : "DNI (opcional)"}
          required={rules.dni}
          name="shipping_address.dni"
          inputMode="numeric"
          pattern="[0-9.]{7,10}"
          title="Ingresá el DNI, 7 u 8 números."
          value={formData["shipping_address.dni"]}
          onChange={handleChange}
          data-testid="shipping-dni-input"
        />
      </div>
    </>
  )
}

export default ShippingAddress
