"use client";

import { useFormStatus } from "react-dom";

export default function ProfileSaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-[#1F1816] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#322724] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C89A84] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none">
      {pending ? "Saving..." : "Save Changes"}
    </button>
  );
}
