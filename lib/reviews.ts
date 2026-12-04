import type { Prisma } from "@prisma/client";

export const REVIEW_TEXT_MAX_LENGTH = 2000;
export const REVIEW_PAGE_SIZE = 10;

export function parseReview(value: unknown): { rating: number; text: string } | null {
  if (!value || typeof value !== "object" || !("rating" in value)) return null;
  const { rating } = value;
  const text = "text" in value ? value.text : "";
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      typeof text !== "string" || text.length > REVIEW_TEXT_MAX_LENGTH) return null;
  return { rating, text: text.trim() };
}

export function parseReviewQuery(params: URLSearchParams): { page: number; orderBy: Prisma.ReviewOrderByWithRelationInput[] } | null {
  const rawPage = params.get("page") ?? "1";
  if (!/^[1-9]\d*$/.test(rawPage)) return null;
  const page = Number(rawPage);
  if (!Number.isSafeInteger(page) || page > 10000) return null;
  const sort = params.get("sort") ?? "newest";
  switch (sort) {
    case "newest": return { page, orderBy: [{ createdAt: "desc" }, { id: "desc" }] };
    case "oldest": return { page, orderBy: [{ createdAt: "asc" }, { id: "asc" }] };
    case "highest": return { page, orderBy: [{ rating: "desc" }, { createdAt: "desc" }, { id: "desc" }] };
    case "lowest": return { page, orderBy: [{ rating: "asc" }, { createdAt: "desc" }, { id: "desc" }] };
    default: return null;
  }
}
