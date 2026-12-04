
type CustomizationProduct = {
  customizationMode: "QUICK" | "FULL" | "NONE";
  requiresPhoto: boolean;
  allowMultiplePhotos: boolean;
  photoMinCount: number;
  photoMaxCount: number;
  requiresCustomName: boolean;
  requiresCustomMessage: boolean;
  requiresAdditionalNotes: boolean;
  requiresDeliveryDate: boolean;
  customFields: Array<{ id: string; label: string; isRequired: boolean }>;
};

function hasValue(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

export function customizationForMode<T>(
  mode: CustomizationProduct["customizationMode"],
  customizations: T
): T {
  return customizations;
}

export function validateCustomizations(
  product: CustomizationProduct,
  customizations: unknown
): string[] {
  if (
    customizations != null &&
    (typeof customizations !== "object" || Array.isArray(customizations))
  ) {
    return ["Customization data must be an object."];
  }

  const data =
    customizations &&
    typeof customizations === "object" &&
    !Array.isArray(customizations)
      ? (customizations as Record<string, unknown>)
      : {};

  const errors: string[] = [];

  // Admin-configured custom fields apply to every customization mode.
  for (const field of product.customFields) {
    if (field.isRequired && !hasValue(data[field.id])) {
      errors.push(`${field.label} is required.`);
    }
  }

  // NONE mode disables built-in customization requirements only.
  if (product.customizationMode === "NONE") {
    return errors;
  }

  let min = Math.max(0, Math.floor(product.photoMinCount || 0));
  let max = Math.max(1, Math.floor(product.photoMaxCount || 1), min);

  const multiple = product.allowMultiplePhotos || max > 1;

  if (!multiple) {
    min = Math.min(min, 1);
    max = Math.min(max, 1);
  }

  const photos = Array.isArray(data.photos)
    ? data.photos.filter(hasValue)
    : [data.customPhotoUrl || data.photo_upload].filter(hasValue);

  if ((product.requiresPhoto || min > 0) && photos.length < Math.max(1, min)) {
    errors.push(`Please upload at least ${Math.max(1, min)} photo(s).`);
  }

  if (photos.length > max) {
    errors.push(`You can upload a maximum of ${max} photo(s).`);
  }

  const requiredFields = [
    [product.requiresCustomName, data.customName, "Custom name"],
    [product.requiresCustomMessage, data.customMessage, "Custom message"],
    [product.requiresAdditionalNotes, data.additionalNotes, "Additional notes"],
    [product.requiresDeliveryDate, data.deliveryDate, "Delivery date"],
    [
      product.customizationMode === "FULL",
      data.whatsappNumber || data.whatsapp,
      "WhatsApp number",
    ],
  ] as const;

  for (const [required, value, label] of requiredFields) {
    if (required && !hasValue(value)) {
      errors.push(`${label} is required.`);
    }
  }

  return errors;
}
