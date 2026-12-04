"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import { UploadButton } from "@uploadthing/react";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import {
  Calendar,
  Type,
  CheckCircle,
  Trash2,
} from "lucide-react";

export type CustomField = {
  id: string;
  label: string;
  fieldType:
    | "SHORT_TEXT"
    | "LONG_TEXT"
    | "DATE_PICKER"
    | "IMAGE_UPLOAD"
    | "COLOR_SELECT";
  isRequired: boolean;
  placeholder?: string;
  maxLength?: number;
  helpText?: string;
};

interface CustomizationEngineProps {
  fields: CustomField[];
  onChange?: (data: Record<string, any>) => void;
}

export default function CustomizationEngine({
  fields,
  onChange,
}: CustomizationEngineProps) {
  const { data: session, status: sessionStatus } = useSession();

  const [formData, setFormData] = useState<Record<string, any>>({});
  const [imagePreviews, setImagePreviews] = useState<
    Record<string, string>
  >({});

  const handleInputChange = (fieldId: string, value: any) => {
    const updated = { ...formData, [fieldId]: value };

    setFormData(updated);

    if (onChange) {
      onChange(updated);
    }
  };

  const removeImage = (fieldId: string) => {
    const updatedPreviews = { ...imagePreviews };

    delete updatedPreviews[fieldId];

    setImagePreviews(updatedPreviews);

    const updatedData = { ...formData };

    delete updatedData[fieldId];

    setFormData(updatedData);

    if (onChange) {
      onChange(updatedData);
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-[#E9E1D9] bg-[#FBF8F4] p-4 sm:space-y-6 sm:p-5">
      <div className="border-b border-[#E9E1D9] pb-3 sm:pb-4">
        <h3 className="font-serif text-xl font-semibold text-[#2C221E]">
          Make it yours
        </h3>

        <p className="mt-1.5 text-xs leading-relaxed text-[#786C66]">
          Add the details you would like us to include.
        </p>
      </div>

      <div className="space-y-5">
        {fields.map((field) => {
          return (
            <div key={field.id} className="space-y-2.5">
              <label className="flex items-center justify-between gap-3 text-sm font-semibold text-[#4C3931]">
                <span className="flex min-w-0 items-center gap-2">
                  <span>{field.label}</span>
                  {field.isRequired ? (
                    <span className="text-[#B45D4C]">*</span>
                  ) : (
                    <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-medium text-[#8A7B72] ring-1 ring-inset ring-[#E9E1D9]">
                      Optional
                    </span>
                  )}
                </span>

                {field.maxLength && formData[field.id] && (
                  <span className="shrink-0 text-xs font-normal text-[#8A7B72]">
                    {formData[field.id].length}/{field.maxLength}
                  </span>
                )}
              </label>

              {/* SHORT TEXT INPUT */}
              {field.fieldType === "SHORT_TEXT" && (
                <div className="relative">
                  <input
                    type="text"
                    maxLength={field.maxLength}
                    placeholder={
                      field.placeholder || "Enter details..."
                    }
                    value={formData[field.id] || ""}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    aria-required={field.isRequired}
                    className="w-full rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 pr-10 text-sm text-[#2C221E] placeholder:text-[#A99B91] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                  />

                  <Type className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-[#A99B91]" />
                </div>
              )}

              {/* LONG TEXT INPUT */}
              {field.fieldType === "LONG_TEXT" && (
                <textarea
                  rows={4}
                  maxLength={field.maxLength}
                  placeholder={
                    field.placeholder || "Write your message..."
                  }
                  value={formData[field.id] || ""}
                  onChange={(e) =>
                    handleInputChange(field.id, e.target.value)
                  }
                  aria-required={field.isRequired}
                  className="w-full resize-y rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 text-sm text-[#2C221E] placeholder:text-[#A99B91] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                />
              )}

              {/* DATE PICKER */}
              {field.fieldType === "DATE_PICKER" && (
                <div className="relative">
                  <input
                    type="date"
                    value={formData[field.id] || ""}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    aria-required={field.isRequired}
                    className="w-full rounded-xl border border-[#E4DAD0] bg-white px-4 py-3 pr-10 text-sm text-[#2C221E] shadow-sm shadow-[#2C221E]/[0.02] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
                  />

                  <Calendar className="pointer-events-none absolute right-3.5 top-3.5 h-4 w-4 text-[#A99B91]" />
                </div>
              )}

              {field.fieldType === "COLOR_SELECT" && (
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    aria-label={field.label}
                    value={formData[field.id] || "#000000"}
                    onChange={(e) => handleInputChange(field.id, e.target.value)}
                    className="h-12 w-20 cursor-pointer rounded-xl border border-[#E4DAD0] bg-white p-1 shadow-sm"
                  />
                  {!formData[field.id] && (
                    <button type="button" onClick={() => handleInputChange(field.id, "#000000")} className="text-sm font-medium text-[#8A6149] underline underline-offset-4">
                      Select black
                    </button>
                  )}
                </div>
              )}

              {/* IMAGE UPLOAD */}
              {field.fieldType === "IMAGE_UPLOAD" && (
                <div>
                  {!imagePreviews[field.id] ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8C8B9] bg-white p-5 transition hover:border-[#B98664] hover:bg-[#FBF8F4] sm:p-7">
                      {sessionStatus === "loading" ? (
                        <span className="text-xs text-[#786C66]">
                          Checking login status...
                        </span>
                      ) : !session ? (
                        <>
                          <span className="text-center text-sm font-semibold text-[#4C3931]">
                            Login required to upload photo
                          </span>

                          <span className="mb-3 mt-1 text-center text-xs text-[#8A7B72]">
                            PNG, JPG up to 8MB
                          </span>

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
                            Login to Upload Photo
                          </button>
                        </>
                      ) : (
                        <>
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
                                "mt-1 text-center text-[10px] text-[#786C66]",
                            }}
                            onClientUploadComplete={(res) => {
                              if (res && res[0]) {
                                const url =
                                  res[0].ufsUrl || res[0].url;

                                if (url) {
                                  setImagePreviews((prev) => ({
                                    ...prev,
                                    [field.id]: url,
                                  }));

                                  handleInputChange(field.id, url);
                                }
                              }
                            }}
                            onUploadError={(error) => {
                              alert(
                                `Upload failed: ${error.message}`
                              );
                            }}
                          />

                          <span className="mt-1 text-center text-[10px] text-taupe">
                            PNG, JPG up to 8MB
                          </span>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-[#E4DAD0] bg-white p-2.5 shadow-sm sm:gap-3 sm:p-3">
                      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                        <img
                          src={imagePreviews[field.id]}
                          alt="Uploaded photo"
                          className="h-12 w-12 shrink-0 rounded-lg object-cover sm:h-14 sm:w-14"
                        />

                        <div className="min-w-0">
                          <p className="flex items-center gap-1 text-xs font-semibold text-[#4C3931]">
                            <CheckCircle className="h-3.5 w-3.5 shrink-0 text-[#54734F]" />
                            Photo Attached
                          </p>

                          <p className="mt-0.5 truncate text-[11px] text-[#8A7B72]">
                            Uploaded successfully
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeImage(field.id)}
                        className="flex shrink-0 items-center justify-center rounded-lg p-2 text-[#786C66] transition hover:bg-rose-50 hover:text-red-500"
                        title="Remove photo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* HELPER TEXT */}
              {field.helpText && (
                <p className="mt-1 text-[11px] leading-relaxed text-[#786C66]">
                  {field.helpText}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}