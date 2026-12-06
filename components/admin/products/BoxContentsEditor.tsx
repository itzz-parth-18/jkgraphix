"use client";

import { Package, Plus, Trash2 } from "lucide-react";

type Props = {
  items: string[];
  onChange: (items: string[]) => void;
};

export default function BoxContentsEditor({ items, onChange }: Props) {
  const filledCount = items.filter((item) => item.trim().length > 0).length;

  return (
    <section className="space-y-5 rounded-2xl border border-[#EFE8E2] bg-white p-4 sm:p-6 shadow-sm">
      <div className="flex flex-wrap items-start gap-4 border-b border-[#EFE8E2] pb-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F6F0EA] text-[#A8795A]">
          <Package className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-serif text-xl font-bold text-[#2C221E]">
            What&apos;s in the box?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#786C66]">
            Add the items included with this product. They appear in a
            dedicated section on the product page. Add a quantity and size
            (for example, 2 × A4 Posters or 1 × 8 × 10 in Frame) for automatic
            totals and combined dimension calculations.
          </p>
        </div>
        <span className="rounded-full bg-[#F8F5F1] px-3 py-1 text-xs font-semibold text-[#786C66]">
          {filledCount} {filledCount === 1 ? "item" : "items"}
        </span>
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F8F5F1] text-xs font-semibold text-[#A8795A]">
                {String(index + 1).padStart(2, "0")}
              </span>
              <input
                type="text"
                value={item}
                onChange={(event) =>
                  onChange(
                    items.map((current, currentIndex) =>
                      currentIndex === index ? event.target.value : current
                    )
                  )
                }
                placeholder="e.g. 2 × A4 Posters"
                aria-label={`Included item ${index + 1}`}
                className="min-w-0 flex-1 rounded-xl border border-[#E8DFD6] bg-[#FDFBF8] px-4 py-3 text-sm text-[#2C221E] placeholder:text-[#A99B91] transition focus:border-[#B98664] focus:outline-none focus:ring-4 focus:ring-[#B98664]/10"
              />
              <button
                type="button"
                onClick={() =>
                  onChange(items.filter((_, currentIndex) => currentIndex !== index))
                }
                aria-label={`Remove included item ${index + 1}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#8A7B72] transition hover:bg-[#FBEFEC] hover:text-[#A34F3F]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#E3D6CA] bg-[#FDFBF8] px-4 py-6 text-center">
          <p className="text-sm font-medium text-[#5F5149]">
            No box contents added yet
          </p>
          <p className="mt-1 text-xs text-[#8A7B72]">
            Add a list item to show this section to shoppers.
          </p>
        </div>
      )}

      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className="inline-flex items-center gap-2 rounded-xl border border-[#D8C8B9] px-4 py-2.5 text-sm font-semibold text-[#6D4D3B] transition hover:border-[#B98664] hover:bg-[#FBF6F1]"
      >
        <Plus className="h-4 w-4" />
        Add included item
      </button>
    </section>
  );
}
