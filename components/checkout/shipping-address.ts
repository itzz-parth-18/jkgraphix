import type { AddressValues, SavedAddress } from "@/components/customer/address-types";

export function isCompleteAddress(address: AddressValues) {
  return Boolean(address.fullName.trim() && address.addressLine1.trim() && address.city.trim() &&
    address.state.trim() && address.country.trim() && /^\d{10}$/.test(address.phone.trim()) &&
    /^\d{6}$/.test(address.pinCode.trim()) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address.email.trim()));
}

export function initialShippingAddress(addresses: SavedAddress[]) {
  return addresses.find((address) => address.isDefault) ?? addresses[0] ?? null;
}
