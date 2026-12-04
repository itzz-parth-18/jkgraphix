"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { UploadButton } from "@uploadthing/react";
import CustomizationEngine from "@/components/CustomizationEngine";
import CartDrawer, { CartItem } from "@/components/CartDrawer";
import CompletedOrdersCounter from "@/components/shared/CompletedOrdersCounter";
import ScrollReveal from "@/components/shared/ScrollReveal";
import WishlistButton from "@/components/customer/WishlistButton";
import ProductReviews, { ProductReviewSummary, type ReviewSummary } from "@/components/product/ProductReviews";
import { summarizeBoxContents } from "@/lib/product-box-summary";
import { enqueueLatestQuantityUpdate } from "@/lib/cart-quantity-queue";
import { useStoreSettings } from "@/components/providers/StoreSettingsProvider";
import {
  ShoppingBag,
  Sparkles,
  Truck,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  MessageCircle,
  ImagePlus,
  X,
  ChevronDown,
  Package,
} from "lucide-react";
import { OurFileRouter } from "@/app/api/uploadthing/core";

type Props = {
  product: any;
  relatedProducts: any[];
  initialVariantId?: string;
};

export default function ProductDetailClient({
  product,
  relatedProducts,
  initialVariantId,
}: Props) {
  const { STORE_NAME, WHATSAPP_NUMBER, COMPLETED_ORDERS_COUNT } = useStoreSettings();
  const { data: session, status: sessionStatus } = useSession();
  const [reviewSummary, setReviewSummary] = useState<ReviewSummary | null>(null);

  const fallbackProductImage =
    "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1000&auto=format&fit=crop&q=60";

  /*
   * Product gallery images are separate from customer-uploaded
   * customization photos.
   *
   * imageUrl = primary product image
   * galleryUrls = additional product gallery images
   */
  const productImages = useMemo(
    () =>
      Array.from(
        new Set(
          [
            product.imageUrl,
            ...(Array.isArray(product.galleryUrls)
              ? product.galleryUrls
              : []),
          ].filter(
            (url): url is string =>
              typeof url === "string" && url.trim().length > 0
          )
        )
      ),
    [product.imageUrl, product.galleryUrls]
  );

  const displayProductImages =
    productImages.length > 0 ? productImages : [fallbackProductImage];
  const boxContents: string[] = Array.isArray(product.boxContents)
    ? product.boxContents.filter(
        (item: unknown): item is string =>
          typeof item === "string" && item.trim().length > 0
      )
    : [];
  const boxSummary = summarizeBoxContents(
    boxContents,
    `${product.name ?? ""} ${product.description ?? ""}`
  );
  const includedPieceLabels = [
    boxSummary.posterCount > 0
      ? `${boxSummary.posterCount} ${boxSummary.posterCount === 1 ? "poster" : "posters"}`
      : "",
    boxSummary.frameCount > 0
      ? `${boxSummary.frameCount} ${boxSummary.frameCount === 1 ? "frame" : "frames"}`
      : "",
  ].filter(Boolean);
  const otherIncludedPieces =
    boxSummary.totalPieces - boxSummary.posterCount - boxSummary.frameCount;
  if (otherIncludedPieces > 0) {
    includedPieceLabels.push(
      `${otherIncludedPieces} ${otherIncludedPieces === 1 ? "other item" : "other items"}`
    );
  }
  const includedPiecesLabel =
    includedPieceLabels.join(" · ") ||
    `${boxSummary.totalPieces} ${boxSummary.totalPieces === 1 ? "item" : "items"}`;
  const hasBoxSummary = boxContents.length > 0 || boxSummary.sizeCount > 0;
  const coversDimensions =
    boxSummary.totalLongSideCm !== null &&
    boxSummary.totalShortSideCm !== null
      ? `${Number(boxSummary.totalLongSideCm.toFixed(1))} × ${Number(
          boxSummary.totalShortSideCm.toFixed(1)
        )} CM`
      : "Add dimensions";

  const [selectedImage, setSelectedImage] = useState(
    displayProductImages[0]
  );

  useEffect(() => {
    if (displayProductImages.length <= 1) return;

    const interval = window.setInterval(() => {
      setSelectedImage((currentImage) => {
        const currentIndex =
          displayProductImages.indexOf(currentImage);

        const nextIndex =
          currentIndex === -1
            ? 0
            : (currentIndex + 1) % displayProductImages.length;

        return displayProductImages[nextIndex];
      });
    }, 3000);

    return () => window.clearInterval(interval);
  }, [displayProductImages]);

  useEffect(() => {
    if (!displayProductImages.includes(selectedImage)) {
      setSelectedImage(displayProductImages[0]);
    }
  }, [displayProductImages, selectedImage]);

  const [customizationData, setCustomizationData] = useState<
    Record<string, any>
  >({});

  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isCartRefreshing, setIsCartRefreshing] = useState(false);
  const [cartLoadError, setCartLoadError] = useState("");
  const pendingQuantityUpdates = useRef(
    new Map<string, { quantity: number }>()
  );
  const [savingItemIds, setSavingItemIds] = useState<Set<string>>(
    new Set()
  );

  const [whatsappNumber, setWhatsappNumber] = useState("");

  const isCR = product.customizationMode === "FULL";
  const [selectedVariantId, setSelectedVariantId] = useState(initialVariantId || "");
  const selectedVariant = product.sizeVariants.find(
    (variant: { id: string }) => variant.id === selectedVariantId
  );
  const selectedPrice = product.hasSizeVariants
    ? selectedVariant?.price
    : Number(product.basePrice);
  const displayPrice = selectedPrice ?? (
    product.sizeVariants.length > 0
      ? Math.min(...product.sizeVariants.map((variant: { price: number }) => variant.price))
      : null
  );
  const originalPrice = product.hasSizeVariants
    ? selectedVariant?.originalPrice
    : product.compareAtPrice;
  const hasDiscount =
    displayPrice != null &&
    originalPrice != null &&
    Number(originalPrice) > Number(displayPrice);
  const discountPercentage = hasDiscount
    ? Math.round(
        ((Number(originalPrice) - Number(displayPrice)) /
          Number(originalPrice)) *
          100
      )
    : 0;

  /*
   * ---------------------------------------------------------
   * PRODUCT PHOTO CONFIG
   * ---------------------------------------------------------
   */

  const rawPhotoMin = Number(product.photoMinCount ?? 0);
  const rawPhotoMax = Number(
    product.photoMaxCount ?? product.maxPhotoUploads ?? 1
  );

  const photoMinCount = Math.max(
    0,
    Number.isFinite(rawPhotoMin) ? Math.floor(rawPhotoMin) : 0
  );

  const photoMaxCount = Math.max(
    photoMinCount,
    Number.isFinite(rawPhotoMax) ? Math.floor(rawPhotoMax) : 1
  );

  const requiresPhoto =
    Boolean(product.requiresPhoto) || photoMinCount > 0;

  const allowMultiplePhotos =
    Boolean(product.allowMultiplePhotos) || photoMaxCount > 1;

  const getPhotoUrls = (data: Record<string, any>): string[] => {
    if (Array.isArray(data.photos)) {
      return data.photos.filter(
        (url: unknown): url is string =>
          typeof url === "string" && url.trim().length > 0
      );
    }

    const legacyPhoto =
      data.customPhotoUrl || data.photo_upload;

    if (
      typeof legacyPhoto === "string" &&
      legacyPhoto.trim().length > 0
    ) {
      return [legacyPhoto];
    }

    return [];
  };

  const photoUrls = getPhotoUrls(customizationData);

  /*
   * ---------------------------------------------------------
   * STANDARD PRODUCT CUSTOMIZATION VALIDATION
   * ---------------------------------------------------------
   */

  const validateCustomFields = () => {
    const errors: string[] = [];

    /*
     * Advanced custom fields created through CustomFieldsEditor
     */
    product.customFields?.forEach((field: any) => {
      const value = customizationData[field.id];

      if (
        field.isRequired &&
        (value === undefined ||
          value === null ||
          String(value).trim() === "")
      ) {
        errors.push(field.label);
      }
    });

    // NONE mode: validate only admin-configured custom fields
    if (product.customizationMode === "NONE") {
      setValidationErrors(errors);
      return errors.length === 0;
    }

    /*
     * Product-level photo requirement
     */
    if (requiresPhoto && photoUrls.length < Math.max(1, photoMinCount)) {
      errors.push(
        photoMinCount <= 1
          ? "Photo upload is required"
          : `${photoMinCount} photos are required`
      );
    }

    if (photoUrls.length > photoMaxCount) {
      errors.push(
        photoMaxCount === 1
          ? "Only 1 photo can be uploaded"
          : `Maximum ${photoMaxCount} photos can be uploaded`
      );
    }

    if (!allowMultiplePhotos && photoUrls.length > 1) {
      errors.push("Only 1 photo can be uploaded for this product");
    }

    /*
     * Standard custom name
     */
    if (
      product.requiresCustomName &&
      !String(customizationData.customName || "").trim()
    ) {
      errors.push("Custom Name");
    }

    /*
     * Standard custom message
     */
    if (
      product.requiresCustomMessage &&
      !String(customizationData.customMessage || "").trim()
    ) {
      errors.push("Custom Message");
    }

    /*
     * Standard additional notes
     */
    if (
      product.requiresAdditionalNotes &&
      !String(customizationData.additionalNotes || "").trim()
    ) {
      errors.push("Additional Notes");
    }

    /*
     * Standard delivery date
     */
    if (
      product.requiresDeliveryDate &&
      !String(customizationData.deliveryDate || "").trim()
    ) {
      errors.push("Delivery Date");
    }

    /*
     * Consultation WhatsApp
     */
    if (isCR && !whatsappNumber.trim()) {
      errors.push("WhatsApp Number (Required for Consultation)");
    }

    setValidationErrors(errors);

    return errors.length === 0;
  };

  /*
   * ---------------------------------------------------------
   * CART
   * ---------------------------------------------------------
   */

  const fetchCart = async () => {
    setIsCartRefreshing(true);
    try {
      const res = await fetch("/api/cart");

      if (res.ok) {
        const data = await res.json();
        const rawItems = Array.isArray(data)
          ? data
          : data.items || [];

        const formattedItems = rawItems.map((item: any) => {
          const cartItem: CartItem = {
            id: item.id,
            productId: item.productId || item.product?.id,
            name:
              item.name ||
              item.product?.name ||
              "Custom Item",
            price: Number(
              item.price ??
                item.productSizeVariant?.price ??
                item.basePrice ??
                item.product?.basePrice ??
                0
            ),
            quantity: Number(item.quantity ?? 1),
            image:
              item.image ||
              item.imageUrl ||
              item.product?.imageUrl ||
              "",
            selectedSize: item.productSizeVariant?.size || null,
            variantIssue: item.variantIssue,
            customizations: item.customizations || {},
          };
          const pendingUpdate = pendingQuantityUpdates.current.get(
            cartItem.id
          );
          return pendingUpdate
            ? { ...cartItem, quantity: pendingUpdate.quantity }
            : cartItem;
        });

        setCartItems(formattedItems);
        setCartLoadError("");
      } else {
        setCartLoadError("Unable to refresh your cart. Please try again.");
      }
    } catch (error) {
      console.error("Failed to fetch cart", error);
      setCartLoadError("Unable to refresh your cart. Please try again.");
    } finally {
      setIsCartRefreshing(false);
    }
  };

  const handleUpdateQuantity = (
    id: string,
    newQty: number
  ) => {
    const currentItem = cartItems.find((item) => item.id === id);
    if (!currentItem || newQty < 1) return;

    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: newQty }
          : item
      )
    );
    setSavingItemIds((current) => new Set(current).add(id));

    enqueueLatestQuantityUpdate(
      pendingQuantityUpdates.current,
      id,
      newQty,
      async (quantityToPersist) => {
        const response = await fetch(`/api/cart/${id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            quantity: quantityToPersist,
          }),
        });

        if (!response.ok) {
          throw new Error(
            `Cart update failed with status ${response.status}.`
          );
        }
      },
      async (error) => {
        console.error("Failed to update quantity", error);
        await fetchCart();
      },
      () =>
        setSavingItemIds((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        })
    );
  };

  const handleAddToCart = async () => {
    if (isAddingToCart) return;
    if (product.hasSizeVariants && !selectedVariant) {
      alert("Please select an available size.");
      return;
    }
    if (!validateCustomFields()) {
      return;
    }

    try {
      /*
       * Preserve the old photo aliases for backward compatibility.
       * New multi-photo data lives in `photos`.
       */
      const finalCustomizations =
        product.customizationMode === "NONE"
          ? { ...customizationData }
          : {
              ...customizationData,
              photos: photoUrls,
              customPhotoUrl: photoUrls[0] || "",
              photo_upload: photoUrls[0] || "",
              ...(isCR ? { whatsappNumber: whatsappNumber.trim() } : {}),
            };

      setIsAddingToCart(true);
      setIsCartOpen(true);

      const res = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: product.id,
          quantity,
          customizations: finalCustomizations,
          variantId: selectedVariant?.id ?? null,
        }),
      });

      /*
       * Agar user logged-in nahi hai
       */
      if (res.status === 401) {
        setIsCartOpen(false);
        localStorage.setItem(
          "pending_cart_item",
          JSON.stringify({
            productId: product.id,
            quantity,
            customizations: finalCustomizations,
            variantId: selectedVariant?.id ?? null,
          })
        );

        window.location.href =
          "/login?callbackUrl=" +
          encodeURIComponent(window.location.pathname);

        return;
      }

      if (!res.ok) {
        let errorMessage = "Failed to add item to cart.";

        try {
          const errorData = await res.json();

          if (
            Array.isArray(errorData.validationErrors) &&
            errorData.validationErrors.length > 0
          ) {
            errorMessage =
              errorData.validationErrors.join("\n");
          } else if (errorData.error) {
            errorMessage = errorData.error;
          }
        } catch {
          // Keep fallback message
        }

        alert(errorMessage);
        return;
      }

      const savedItem: unknown = await res.json();
      if (
        !savedItem ||
        typeof savedItem !== "object" ||
        !("id" in savedItem) ||
        typeof savedItem.id !== "string" ||
        !("quantity" in savedItem) ||
        typeof savedItem.quantity !== "number"
      ) {
        throw new Error("The cart returned an invalid saved item.");
      }

      const addedItem: CartItem = {
        id: savedItem.id,
        productId: product.id,
        name: product.name || "Custom Item",
        price: Number(selectedVariant?.price ?? product.basePrice ?? 0),
        quantity: savedItem.quantity,
        image: product.imageUrl || "",
        selectedSize: selectedVariant?.size ?? null,
        customizations: finalCustomizations,
      };

      setCartItems((current) => {
        const alreadyInCart = current.some(
          (item) => item.id === addedItem.id
        );
        return alreadyInCart
          ? current.map((item) =>
              item.id === addedItem.id ? addedItem : item
            )
          : [addedItem, ...current];
      });
      void fetchCart();
    } catch (error) {
      console.error(error);
      alert("Something went wrong.");
    } finally {
      setIsAddingToCart(false);
    }
  };

  const handleRemoveItem = async (id: string) => {
    setCartItems((prev) =>
      prev.filter((item) => item.id !== id)
    );

    try {
      await fetch(`/api/cart/${id}`, {
        method: "DELETE",
      });
    } catch (error) {
      console.error("Failed to remove item", error);
    }
  };

  /*
   * ---------------------------------------------------------
   * STANDARD CUSTOMIZATION HANDLER
   * ---------------------------------------------------------
   */

  const updateCustomization = (
    key: string,
    value: any
  ) => {
    setCustomizationData((prev) => ({
      ...prev,
      [key]: value,
    }));

    if (validationErrors.length > 0) {
      setValidationErrors([]);
    }
  };

  /*
   * ---------------------------------------------------------
   * PHOTO UPLOAD
   * ---------------------------------------------------------
   */

  const handlePhotoUploadComplete = (res: any[]) => {
    if (!res || res.length === 0) {
      return;
    }

    const uploadedUrls = res
      .map((file: any) => file?.ufsUrl || file?.url)
      .filter(
        (url: unknown): url is string =>
          typeof url === "string" &&
          url.trim().length > 0
      );

    if (uploadedUrls.length === 0) {
      return;
    }

    setCustomizationData((prev) => {
      const existingPhotos = getPhotoUrls(prev);

      const mergedPhotos = Array.from(
        new Set([...existingPhotos, ...uploadedUrls])
      ).slice(0, photoMaxCount);

      return {
        ...prev,
        photos: mergedPhotos,

        /*
         * Backward-compatible aliases
         */
        photo_upload: mergedPhotos[0] || "",
        customPhotoUrl: mergedPhotos[0] || "",
      };
    });

    setValidationErrors([]);
  };

  const removePhoto = (urlToRemove: string) => {
    setCustomizationData((prev) => {
      const remainingPhotos = getPhotoUrls(prev).filter(
        (url) => url !== urlToRemove
      );

      return {
        ...prev,
        photos: remainingPhotos,
        photo_upload: remainingPhotos[0] || "",
        customPhotoUrl: remainingPhotos[0] || "",
      };
    });

    setValidationErrors([]);
  };

  /*
   * ---------------------------------------------------------
   * PHOTO LABEL
   * ---------------------------------------------------------
   */

  const getPhotoLabel = () => {
    if (photoMinCount === photoMaxCount) {
      if (photoMinCount === 0) {
        return "Upload High-Resolution Photo (Optional)";
      }

      if (photoMinCount === 1) {
        return "Upload High-Resolution Photo";
      }

      return `Upload ${photoMinCount} Photos`;
    }

    if (photoMinCount === 0) {
      return `Upload Photos (Up to ${photoMaxCount})`;
    }

    return `Upload ${photoMinCount}–${photoMaxCount} Photos`;
  };

  /*
   * ---------------------------------------------------------
   * UI
   * ---------------------------------------------------------
   */

  return (
    <>
      <style jsx>{`
        .product-gallery-progress {
          width: 0%;
          animation: productGalleryProgress 3s linear forwards;
        }

        @keyframes productGalleryProgress {
          from {
            width: 0%;
          }
          to {
            width: 100%;
          }
        }

        @media (min-width: 1024px) {
          .product-gallery-sticky {
            position: sticky;
            top: max(5.25rem, calc(100vh - 52.25rem));
          }
        }
      `}</style>

      <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 sm:py-9 lg:px-10 lg:py-12">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-12 xl:gap-16">
        {/* Gallery */}
        <div className="space-y-4 lg:col-span-7 lg:space-y-5">
          <div className="product-gallery-sticky space-y-4 lg:space-y-5">
          <div className="group relative aspect-square w-full overflow-hidden rounded-[1.75rem] border border-[#E8DFD6] bg-[radial-gradient(ellipse_at_center,_#fff_0%,_#F5F0E9_72%)] shadow-[0_24px_70px_-42px_rgba(44,34,30,0.45)] sm:rounded-[2rem] lg:aspect-auto lg:h-[calc(100vh-15rem)] lg:max-h-[680px]">
            <img
              src={selectedImage}
              alt={product.name}
              className="h-full w-full object-contain p-3 transition-transform duration-700 group-hover:scale-[1.015] sm:p-6 lg:p-8"
            />

            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#4C3931] shadow-sm backdrop-blur-md sm:left-5 sm:top-5 sm:text-[11px]">
              <Sparkles className="h-3.5 w-3.5 text-[#B98664]" />
              Made with care
            </span>
            {hasDiscount && (
              <span className="absolute right-3 top-3 rounded-full bg-[#2C221E] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white shadow-sm sm:right-5 sm:top-5 sm:text-[11px]">
                Save {discountPercentage}%
              </span>
            )}
          </div>

          {displayProductImages.length > 1 && (
            <div
              className="flex w-full gap-2 px-1"
              role="tablist"
              aria-label="Product image slideshow"
            >
              {displayProductImages.map((img, idx) => {
                const selectedIndex = displayProductImages.indexOf(
                  selectedImage
                );
                const isActive = selectedImage === img;
                const isCompleted =
                  selectedIndex !== -1 && idx < selectedIndex;

                return (
                  <button
                    key={`progress-${img}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(img)}
                    aria-label={`View product image ${idx + 1}`}
                    className="relative h-1 flex-1 overflow-hidden rounded-full bg-[#E7DED5]"
                    role="tab"
                    aria-selected={isActive}
                  >
                    {isCompleted && (
                      <span className="absolute inset-0 rounded-full bg-[#B98664]" />
                    )}

                    {isActive && (
                      <span
                        key={`progress-fill-${img}-${idx}`}
                        className="product-gallery-progress absolute inset-y-0 left-0 rounded-full bg-[#B98664]"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex gap-2.5 overflow-x-auto px-0.5 pb-2 sm:gap-3">
            {displayProductImages.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                onClick={() => setSelectedImage(img)}
                aria-label={`View product image ${idx + 1}`}
                aria-pressed={selectedImage === img}
                className={`relative h-[4.5rem] w-[4.5rem] shrink-0 overflow-hidden rounded-2xl border bg-white p-1 transition duration-200 sm:h-24 sm:w-24 ${
                  selectedImage === img
                    ? "border-[#B98664] shadow-[0_6px_18px_-8px_rgba(44,34,30,0.45)]"
                    : "border-[#E8DFD6] opacity-75 hover:border-[#C9A88F] hover:opacity-100"
                }`}
              >
                <img
                  src={img}
                  alt={`${product.name} image ${idx + 1}`}
                  className="h-full w-full rounded-xl object-cover"
                />
              </button>
            ))}
          </div>
          </div>
        </div>

        {/* Customization & Purchase */}
        <div className="lg:col-span-5">
          <div className="space-y-6 rounded-[1.75rem] border border-[#E9E1D9] bg-white p-5 shadow-[0_20px_60px_-45px_rgba(44,34,30,0.55)] sm:space-y-7 sm:rounded-[2rem] sm:p-7 lg:p-8">
            <div>
            <ProductReviewSummary summary={reviewSummary} />

            <div className="mt-2 flex items-start justify-between gap-3">
              <h1 className="min-w-0 flex-1 break-words font-serif text-[2rem] font-semibold leading-[1.12] tracking-[-0.035em] text-[#2C221E] sm:text-4xl">
                {product.name}
              </h1>
              <div className="max-w-28 shrink-0"><WishlistButton productId={product.id} productName={product.name} text /></div>
            </div>

            {hasBoxSummary && (
              <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
                <div className="min-w-0 rounded-xl border border-[#EFE8E2] bg-[#FDFBF8] px-2 py-2 sm:rounded-2xl sm:px-2.5 sm:py-2.5">
                  <p className="truncate text-[8px] font-bold uppercase tracking-[0.08em] text-[#8A7B72] sm:text-[9px]">
                    In the set
                  </p>
                  <p
                    className="mt-0.5 truncate text-[10px] font-semibold text-[#2C221E] sm:text-xs"
                    title={includedPiecesLabel}
                  >
                    {includedPiecesLabel}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border border-[#EFE8E2] bg-[#FDFBF8] px-2 py-2 sm:rounded-2xl sm:px-2.5 sm:py-2.5">
                  <p className="truncate text-[8px] font-bold uppercase tracking-[0.08em] text-[#8A7B72] sm:text-[9px]">
                    {boxSummary.sizeCount > 0 ? "Sizes included" : "Box entries"}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] font-semibold text-[#2C221E] sm:text-xs">
                    {boxSummary.sizeCount > 0
                      ? `${boxSummary.sizeCount} ${boxSummary.sizeCount === 1 ? "format" : "formats"}`
                      : `${boxSummary.itemTypeCount} ${boxSummary.itemTypeCount === 1 ? "entry" : "entries"}`}
                  </p>
                </div>

                <div className="min-w-0 rounded-xl border border-[#DDE8D9] bg-[#F4F8F1] px-2 py-2 sm:rounded-2xl sm:px-2.5 sm:py-2.5">
                    <p className="truncate text-[8px] font-bold uppercase tracking-[0.08em] text-[#597353] sm:text-[9px]">
                      Covers
                    </p>
                    <p
                      className="mt-0.5 truncate text-[10px] font-semibold text-[#2C221E] sm:text-xs"
                      title={coversDimensions}
                    >
                      {coversDimensions}
                    </p>
                </div>
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {product.isBestSeller && (
                  <span className="rounded-full bg-[#2C221E] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-white">
                    Best Seller
                  </span>
                )}

                {product.isMostPopular && (
                  <span className="rounded-full bg-[#EAF1E8] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#476347]">
                    Most Popular
                  </span>
                )}

                {product.isBestValue && (
                  <span className="rounded-full bg-[#E9F0EF] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#42635F]">
                    Best Value
                  </span>
                )}

                {product.isOnSale && (
                  <span className="rounded-full bg-[#F7E7E2] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-[#A34F3F]">
                    On Sale
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-end gap-x-3 gap-y-2 border-y border-[#F0EAE4] py-4">
                <span className="font-serif text-3xl font-semibold tracking-tight text-[#2C221E] sm:text-[2.25rem]">
                  {displayPrice == null
                    ? "Unavailable"
                    : `${product.hasSizeVariants && !selectedVariant ? "From " : ""}₹${Number(displayPrice).toFixed(2)}`}
                </span>

                {hasDiscount && (
                  <>
                    <span className="pb-1 text-sm text-[#A79B93] line-through">
                      ₹{Number(originalPrice).toFixed(2)}
                    </span>
                    <span className="pb-1 text-xs font-semibold text-[#54734F]">
                      Save ₹{(Number(originalPrice) - Number(displayPrice)).toFixed(2)}
                    </span>
                    <span className="mb-1 rounded-full bg-[#EAF1E8] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#476347]">
                      {discountPercentage}% OFF
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {product.hasSizeVariants && (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#2C221E]">Choose a size</p>
              {product.sizeVariants.length === 0 ? (
                <p className="text-sm text-red-600">No sizes currently available.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {product.sizeVariants.map((variant: { id: string; size: string; price: number }) => (
                    <button
                      key={variant.id}
                      type="button"
                      aria-pressed={selectedVariantId === variant.id}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
                        selectedVariantId === variant.id
                          ? "border-[#2C221E] bg-[#2C221E] text-white shadow-sm"
                          : "border-[#E8DFD6] bg-[#FDFBF8] text-[#5F5149] hover:border-[#B98664] hover:bg-[#FBF6F1]"
                      }`}
                    >
                      {variant.size} · ₹{Number(variant.price).toFixed(2)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Existing advanced custom fields */}
          {product.customFields?.length > 0 && (
            <CustomizationEngine
              fields={product.customFields || []}
              onChange={(data) => {
                setCustomizationData((prev) => ({
                  ...prev,
                  ...data,
                }));

                if (validationErrors.length > 0) {
                  setValidationErrors([]);
                }
              }}
            />
          )}

          {/* -------------------------------------------------
              STANDARD PRODUCT CUSTOMIZATIONS
              ------------------------------------------------- */}

          {product.customizationMode !== "NONE" && (
            (product.requiresCustomName ||
              product.requiresCustomMessage ||
              product.requiresAdditionalNotes ||
              product.requiresDeliveryDate) && (
              <div className="space-y-5 rounded-2xl border border-[#E9E1D9] bg-[#FBF8F4] p-4 sm:p-5">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#2C221E]">
                    Personalize Your Order
                  </h3>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#786C66]">
                    Please enter the details exactly as you want
                    them printed.
                  </p>
                </div>

                {/* Custom Name */}
                {product.requiresCustomName && (
                  <div className="space-y-2">
                    <label className="block text-sm font-semibold text-[#4C3931]">
                    Custom Name{" "}
                    <span className="text-rose-500">*</span>
                  </label>

                  <input
                    type="text"
                    maxLength={100}
                    value={customizationData.customName || ""}
                    onChange={(e) =>
                      updateCustomization(
                        "customName",
                        e.target.value
                      )
                    }
                    placeholder="Enter the name to be printed"
                    className="w-full rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 text-sm text-[#2C221E] placeholder:text-[#A99B91] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                  />
                </div>
              )}

              {/* Custom Message */}
              {product.requiresCustomMessage && (
                <div className="space-y-2">
                  <label className="flex items-center justify-between text-sm font-semibold text-[#4C3931]">
                    <span>
                      Custom Message{" "}
                      <span className="text-rose-500">*</span>
                    </span>

                    <span className="text-xs font-normal text-[#8A7B72]">
                      {(customizationData.customMessage || "")
                        .length}
                      /500
                    </span>
                  </label>

                  <textarea
                    rows={4}
                    maxLength={500}
                    value={
                      customizationData.customMessage || ""
                    }
                    onChange={(e) =>
                      updateCustomization(
                        "customMessage",
                        e.target.value
                      )
                    }
                    placeholder="Write the message you want to be printed"
                    className="w-full resize-none rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 text-sm text-[#2C221E] placeholder:text-[#A99B91] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                  />
                </div>
              )}

              {/* Additional Notes */}
              {product.requiresAdditionalNotes && (
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-[#4C3931]">
                    Additional Notes{" "}
                    <span className="text-rose-500">*</span>
                  </label>

                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={
                      customizationData.additionalNotes || ""
                    }
                    onChange={(e) =>
                      updateCustomization(
                        "additionalNotes",
                        e.target.value
                      )
                    }
                    placeholder="Any special instructions for your order..."
                    className="w-full resize-none rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 text-sm text-[#2C221E] placeholder:text-[#A99B91] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                  />
                </div>
              )}

              {/* Delivery Date */}
              {product.requiresDeliveryDate && (
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-[#4C3931]">
                    Preferred Delivery Date{" "}
                    <span className="text-rose-500">*</span>
                  </label>

                  <input
                    type="date"
                    value={
                      customizationData.deliveryDate || ""
                    }
                    onChange={(e) =>
                      updateCustomization(
                        "deliveryDate",
                        e.target.value
                      )
                    }
                    className="w-full rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 text-sm text-[#2C221E] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                  />
                </div>
              )}
            </div>
            )
          )}

          {/* -------------------------------------------------
              MULTI PHOTO UPLOAD
              ------------------------------------------------- */}

          {product.customizationMode !== "NONE" && (requiresPhoto || photoMaxCount > 0) && (
            <div className="space-y-3 border-t border-[#F0EAE4] pt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <label className="block text-sm font-semibold text-[#4C3931]">
                    {getPhotoLabel()}
                    {requiresPhoto && (
                      <span className="ml-1 text-[#B45D4C]">
                        *
                      </span>
                    )}
                  </label>

                  <p className="mt-1.5 text-xs leading-relaxed text-[#786C66]">
                    {photoMinCount === photoMaxCount &&
                    photoMinCount > 1
                      ? `Please upload exactly ${photoMinCount} photos.`
                      : photoMaxCount > 1
                        ? `Select multiple photos together. ${photoMinCount > 0 ? `At least ${photoMinCount} required. ` : ""}Maximum ${photoMaxCount}.`
                        : requiresPhoto
                          ? "Please upload your photo before adding the product to cart."
                          : "You may upload a photo if needed."}
                  </p>
                </div>

                {photoMaxCount > 0 && (
                  <span className="shrink-0 rounded-full bg-[#F4EFE9] px-3 py-1.5 text-[11px] font-semibold text-[#6B5A50]">
                    {photoUrls.length}/{photoMaxCount}
                  </span>
                )}
              </div>

              <div className="rounded-2xl border border-dashed border-[#D8C8B9] bg-[linear-gradient(145deg,#FBF8F4_0%,#F7F1EA_100%)] p-4 transition hover:border-[#B98664] sm:p-5">
                {/* Uploaded photos */}
                {photoUrls.length > 0 && (
                  <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {photoUrls.map((url, index) => (
                      <div
                        key={`${url}-${index}`}
                        className="group relative overflow-hidden rounded-2xl border border-[#E8DFD6] bg-white shadow-sm"
                      >
                        <img
                          src={url}
                          alt={`Uploaded customer photo ${index + 1}`}
                          className="aspect-square w-full object-cover"
                        />

                        <div className="absolute left-2 top-2 rounded-full bg-black/65 px-2 py-1 text-[10px] font-semibold text-white">
                          {index + 1}
                        </div>

                        <button
                          type="button"
                          onClick={() => removePhoto(url)}
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#6E625C] shadow-md transition hover:bg-rose-50 hover:text-red-600"
                          title="Remove photo"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Upload button */}
                {photoUrls.length < photoMaxCount && (
                  <>
                    {sessionStatus === "loading" ? (
                      <div className="flex flex-col items-center justify-center py-5">
                        <p className="text-xs text-[#786C66]">
                          Checking login status...
                        </p>
                      </div>
                    ) : !session ? (
                      <div className="flex flex-col items-center justify-center py-5">
                        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#A8795A] shadow-sm">
                          <ImagePlus className="h-5 w-5" />
                        </span>

                        <p className="mb-1 text-center text-sm font-semibold text-[#4C3931]">
                          Login required to upload photos
                        </p>

                        <p className="mb-4 text-center text-xs text-[#8A7B72]">
                          Add your reference images after signing in.
                        </p>

                        <button
                          type="button"
                          onClick={() => {
                            window.location.href =
                              "/login?callbackUrl=" +
                              encodeURIComponent(
                                window.location.pathname
                              );
                          }}
                          className="cursor-pointer rounded-xl bg-[#2C221E] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#49372F]"
                        >
                          Login to Upload
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <UploadButton<
                          OurFileRouter,
                          "customerPhotoUploader"
                        >
                          endpoint="customerPhotoUploader"
                          appearance={{
                            button:
                              "bg-[#1F1816] text-[#F9F6F2] font-medium text-xs px-5 py-2.5 rounded-xl hover:bg-[#322724] transition shadow-sm cursor-pointer ut-readying:bg-gray-400",
                            container:
                              "flex w-full flex-col items-center justify-center gap-2",
                            allowedContent:
                              "mt-1 text-center text-[11px] text-[#786C66]",
                          }}
                          onBeforeUploadBegin={(files) => {
                            const remaining =
                              photoMaxCount -
                              photoUrls.length;

                            if (remaining <= 0) {
                              return [];
                            }

                            if (files.length > remaining) {
                              alert(
                                `This product allows a maximum of ${photoMaxCount} photos. Only ${remaining} more photo${remaining === 1 ? "" : "s"} can be uploaded.`
                              );

                              return files.slice(
                                0,
                                remaining
                              );
                            }

                            return files;
                          }}
                          onClientUploadComplete={(res: any[]) => {
                            handlePhotoUploadComplete(res);
                          }}
                          onUploadError={(error: Error) => {
                            alert(
                              `Upload failed: ${error.message}`
                            );
                          }}
                        />

                        <p className="mt-3 text-center text-[10px] leading-relaxed text-[#786C66] sm:text-[11px]">
                          Select multiple photos together •
                          PNG/JPG up to 8MB each
                        </p>
                      </div>
                    )}
                  </>
                )}

                {/* Max reached */}
                {photoUrls.length >= photoMaxCount &&
                  photoMaxCount > 0 && (
                    <div className="flex items-center justify-center gap-2 border-t border-[#E8DFD6] pt-3">
                      <CheckCircle2 className="h-4 w-4 text-[#54734F]" />

                      <span className="text-xs font-semibold text-[#54734F]">
                        {photoMaxCount === 1
                          ? "Photo attached successfully"
                          : `All ${photoMaxCount} photos uploaded successfully`}
                      </span>
                    </div>
                  )}
              </div>
            </div>
          )}

          {/* WhatsApp for CR */}
          {isCR && (
            <div className="space-y-3 border-t border-[#F0EAE4] pt-5">
              <label className="block text-sm font-semibold text-[#4C3931]">
                WhatsApp Number{" "}
                <span className="text-red-500">*</span>
              </label>

              <p className="text-xs leading-relaxed text-[#786C66]">
                Required for custom consultation before order
                processing.
              </p>

              <input
                type="tel"
                value={whatsappNumber}
                onChange={(e) => {
                  setWhatsappNumber(e.target.value);

                  if (validationErrors.length > 0) {
                    setValidationErrors([]);
                  }
                }}
                placeholder="+91 98765 43210"
                className="w-full rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 text-sm text-[#2C221E] shadow-sm transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
              />
            </div>
          )}

          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="rounded-2xl border border-[#E8B9B0] bg-[#FFF6F3] p-4 sm:p-5">
              <p className="mb-2 text-sm font-semibold text-red-700">
                Please complete the required fields:
              </p>

              <ul className="list-disc space-y-1 pl-5 text-sm text-[#A34F3F]">
                {validationErrors.map((error) => (
                  <li key={error}>{error}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Purchase */}
          <div className="space-y-5 border-t border-[#F0EAE4] pt-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
              <div className="flex h-14 w-fit shrink-0 items-center rounded-2xl border border-[#E8DFD6] bg-[#F9F5F0] px-2">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() =>
                    setQuantity(
                      Math.max(1, quantity - 1)
                    )
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-medium text-[#786C66] transition hover:bg-white hover:text-[#2C221E]"
                >
                  −
                </button>

                <span className="w-9 text-center text-sm font-semibold tabular-nums text-[#2C221E]">
                  {quantity}
                </span>

                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setQuantity(quantity + 1)
                  }
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-lg font-medium text-[#786C66] transition hover:bg-white hover:text-[#2C221E]"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={
                  isAddingToCart ||
                  (product.hasSizeVariants && !selectedVariant)
                }
                className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#2C221E] px-5 py-3.5 text-sm font-semibold whitespace-nowrap text-white shadow-[0_12px_24px_-12px_rgba(44,34,30,0.65)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#49372F] hover:shadow-[0_16px_30px_-14px_rgba(44,34,30,0.65)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:flex-1"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                {selectedPrice == null
                  ? "Choose a size"
                  : isAddingToCart
                    ? "Adding to cart…"
                    : `Add to cart · ₹${(Number(selectedPrice) * quantity).toFixed(2)}`}
              </button>

              {isCR && (
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
                    `Hi ${STORE_NAME}, I am interested in designing a custom ${product.name}.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border border-[#C7D9C3] bg-[#F4F8F1] px-4 py-3 text-sm font-semibold text-[#476347] transition hover:bg-[#EAF1E8] active:scale-[0.99] sm:flex-1"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  Chat on WhatsApp
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-2xl bg-[#F8F5F1] px-3.5 py-3 text-xs leading-relaxed text-[#6F625A]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#A8795A] shadow-sm">
                  <Truck className="h-4 w-4" />
                </span>
                <span>
                  <strong className="block font-semibold text-[#4C3931]">Made to order</strong>
                  Ships in 2–3 workshop days
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-[#F8F5F1] px-3.5 py-3 text-xs leading-relaxed text-[#6F625A]">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#54734F] shadow-sm">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span>
                  <strong className="block font-semibold text-[#4C3931]">Made with care</strong>
                  Quality guarantee
                </span>
              </div>
            </div>

            {boxContents.length > 0 && (
              <section className="relative overflow-hidden rounded-[1.75rem] border border-[#E8DFD6] bg-white p-5 shadow-[0_20px_55px_-42px_rgba(44,34,30,0.5)] sm:rounded-[2rem] sm:p-6">
                <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[#F6F0EA] blur-2xl" />
                <div className="relative">
                  <div className="mb-5 flex items-center justify-between gap-4 border-b border-[#F0EAE4] pb-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F6F0EA] text-[#A8795A]">
                        <Package className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#A8795A]">
                          Included with your order
                        </p>
                        <h2 className="mt-1 font-serif text-xl font-semibold tracking-tight text-[#2C221E] sm:text-2xl">
                          What&apos;s in the box?
                        </h2>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#F8F5F1] px-3 py-1.5 text-[10px] font-semibold text-[#6F625A]">
                      {boxContents.length} {boxContents.length === 1 ? "item" : "items"}
                    </span>
                  </div>

                  <ul className="grid gap-2.5 sm:grid-cols-2">
                    {boxContents.map((item, index) => (
                      <li
                        key={`${index}-${item}`}
                        className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#F0EAE4] bg-[#FDFBF8] px-3.5 py-3"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[10px] font-bold text-[#A8795A] shadow-sm">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1 text-sm font-medium leading-snug text-[#51443D]">
                          {item}
                        </span>
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#78916E]" />
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            <div className="space-y-2 border-t border-[#F0EAE4] pt-4">
              <details className="group rounded-2xl border border-[#EEE6DE] bg-[#FDFBF8]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 text-sm font-semibold text-[#49372F] marker:hidden">
                  Product details
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#8A7B72] transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-[#EEE6DE] px-4 py-4 text-sm leading-7 text-[#786C66]">
                  {product.description || `A thoughtfully made ${STORE_NAME} product.`}
                </div>
              </details>

              <details className="group rounded-2xl border border-[#EEE6DE] bg-[#FDFBF8]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 text-sm font-semibold text-[#49372F] marker:hidden">
                  Shipping & quality
                  <ChevronDown className="h-4 w-4 shrink-0 text-[#8A7B72] transition-transform group-open:rotate-180" />
                </summary>
                <div className="border-t border-[#EEE6DE] px-4 py-4 text-sm leading-7 text-[#786C66]">
                  <p>Prepared in our workshop and ships in 2–3 workshop days.</p>
                  <p className="mt-1">Shipping charges are calculated at checkout. Every order is covered by our quality guarantee.</p>
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>
      </div>

      <ProductReviews productId={product.id} slug={product.slug} onSummaryChange={setReviewSummary} />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <ScrollReveal className="mt-12 sm:mt-16 lg:mt-20">
          <section className="border-t border-[#E8DFD6] pt-8 sm:pt-10">
            <details open className="group">
              <summary className="mb-5 flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden sm:mb-7">
                <span>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#A8795A]">
                    Find your next favorite
                  </span>
                  <span className="mt-1 block font-serif text-2xl font-semibold tracking-tight text-[#2C221E] sm:text-3xl">
                    More from {STORE_NAME}
                  </span>
                </span>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E8DFD6] bg-white text-[#6F625A] transition group-open:bg-[#2C221E] group-open:text-white">
                  <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
                </span>
              </summary>

              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
                {relatedProducts.map((item) => (
                  <a
                    key={item.id}
                    href={`/shop/${item.slug}`}
                    className="group/card overflow-hidden rounded-2xl border border-[#E9E1D9] bg-white shadow-[0_8px_24px_-18px_rgba(44,34,30,0.35)] transition duration-300 hover:-translate-y-1 hover:border-[#D5BBA7] hover:shadow-[0_20px_40px_-24px_rgba(44,34,30,0.35)]"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-[#F4EFE9]">
                      <img
                        src={
                          item.imageUrl ||
                          "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=800&auto=format&fit=crop&q=60"
                        }
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-105"
                      />

                      {(item.isBestSeller || item.isMostPopular || item.isBestValue || item.isOnSale) && (
                        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
                          {item.isBestSeller && (
                            <span className="rounded-full bg-[#2C221E]/90 px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-white">
                              Best Seller
                            </span>
                          )}

                          {item.isMostPopular && (
                            <span className="rounded-full bg-[#476347] px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-white">
                              Most Popular
                            </span>
                          )}

                          {item.isBestValue && (
                            <span className="rounded-full bg-[#42635F] px-2 py-1 text-[8px] font-bold uppercase tracking-wide text-white">
                              Best Value
                            </span>
                          )}

                          {item.isOnSale && (
                            <span className="rounded-full bg-[#A34F3F] px-2 py-1 text-[8px] font-bold uppercase tracking-[0.12em] text-white">
                              On Sale
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="p-3.5 sm:p-4">
                      <h3 className="line-clamp-2 min-h-[2.5rem] font-serif text-sm font-semibold leading-snug text-[#2C221E] sm:text-base">
                        {item.name}
                      </h3>

                      <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                        <span className="text-base font-semibold text-[#2C221E] sm:text-lg">
                          ₹{Number(item.basePrice).toFixed(2)}
                        </span>

                        {Number(item.compareAtPrice) > Number(item.basePrice) && (
                          <>
                            <span className="text-xs text-[#A79B93] line-through">
                              ₹{Number(item.compareAtPrice).toFixed(2)}
                            </span>
                            <span className="text-[10px] font-semibold text-[#54734F]">
                              {Math.round(
                                ((Number(item.compareAtPrice) - Number(item.basePrice)) /
                                  Number(item.compareAtPrice)) *
                                  100
                              )}% OFF
                            </span>
                          </>
                        )}
                      </div>

                      {Number(item.compareAtPrice) > Number(item.basePrice) && (
                        <p className="mt-1 text-[10px] font-medium text-[#54734F]">
                          Save ₹{(Number(item.compareAtPrice) - Number(item.basePrice)).toFixed(2)}
                        </p>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            </details>
          </section>
        </ScrollReveal>
      )}

      <ScrollReveal className="mt-10 sm:mt-14">
        <section className="rounded-[1.75rem] border border-[#E8DFD6] bg-[#F7F3EC] px-5 py-8 text-center shadow-[0_20px_55px_-42px_rgba(44,34,30,0.5)] sm:rounded-[2rem] sm:px-8 sm:py-10">
          <div className="mb-2 flex items-center justify-center gap-2 text-[#A8795A]">
            <CheckCircle2 className="h-5 w-5" />
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] sm:text-xs">
              Our Growing Journey
            </span>
          </div>
          <div className="font-extrabold leading-none tracking-tight text-[#2C221E]">
            <CompletedOrdersCounter
              count={Number(COMPLETED_ORDERS_COUNT)}
              className="text-5xl sm:text-6xl"
            />
          </div>
          <p className="mt-2 text-sm font-bold tracking-wide text-[#514438] sm:text-base">
            Orders Successfully Completed
          </p>
          <p className="mt-1 text-xs text-[#998A7B] sm:text-sm">
            Every order adds to our story.
          </p>
        </section>
      </ScrollReveal>

        <CartDrawer
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cartItems}
          onRemoveItem={handleRemoveItem}
          onUpdateQuantity={handleUpdateQuantity}
          isRefreshing={isCartRefreshing}
          cartLoadError={cartLoadError}
          onRetryCart={() => void fetchCart()}
          isAddingItem={isAddingToCart}
          savingItemIds={savingItemIds}
        />
      </div>
    </>
  );
}