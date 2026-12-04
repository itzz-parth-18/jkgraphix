export type AddressValues = {
  fullName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
};

export type SavedAddress = AddressValues & {
  id: string;
  isDefault: boolean;
};

export const addressFields: { name: keyof AddressValues; label: string; type?: string }[] = [
  { name: "fullName", label: "Full name" },
  { name: "phone", label: "Phone number" },
  { name: "email", label: "Email", type: "email" },
  { name: "addressLine1", label: "Address line 1" },
  { name: "addressLine2", label: "Address line 2" },
  { name: "city", label: "City" },
  { name: "state", label: "State" },
  { name: "pinCode", label: "PIN code" },
  { name: "country", label: "Country" },
];

export const emptyAddress: AddressValues = {
  fullName: "", phone: "", email: "", addressLine1: "", addressLine2: "",
  city: "", state: "", pinCode: "", country: "India",
};
