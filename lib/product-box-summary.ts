const A_SERIES_DIMENSIONS_MM: Record<number, readonly [number, number]> = {
  0: [841, 1189],
  1: [594, 841],
  2: [420, 594],
  3: [297, 420],
  4: [210, 297],
  5: [148, 210],
  6: [105, 148],
};

type ParsedSize = {
  key: string;
  longSideCm: number;
  shortSideCm: number;
};

export type ProductBoxSummary = {
  totalPieces: number;
  posterCount: number;
  frameCount: number;
  itemTypeCount: number;
  sizeCount: number;
  totalLongSideCm: number | null;
  totalShortSideCm: number | null;
};

function normalizeUnit(unit: string | undefined): string | null {
  if (!unit) return null;
  if (unit === '"') return "in";
  if (unit.toLowerCase() === "mm") return "mm";
  if (unit.toLowerCase() === "cm") return "cm";
  return "in";
}

function toCentimeters(value: number, unit: string): number {
  if (unit === "mm") return value / 10;
  if (unit === "cm") return value;
  return value * 2.54;
}

function createSize(firstSideCm: number, secondSideCm: number): ParsedSize {
  const [shortSideCm, longSideCm] = [firstSideCm, secondSideCm].sort(
    (first, second) => first - second
  );

  return {
    key: `${Math.round(shortSideCm * 10)}x${Math.round(longSideCm * 10)}mm`,
    longSideCm,
    shortSideCm,
  };
}

function parseSizesFromText(text: string): ParsedSize[] {
  const sizes: ParsedSize[] = [];
  const seen = new Set<string>();

  const addSize = (size: ParsedSize) => {
    if (seen.has(size.key)) return;
    seen.add(size.key);
    sizes.push(size);
  };

  const aSeriesRegex = /\bA([0-6])\b/gi;
  let aSeriesMatch: RegExpExecArray | null;
  while ((aSeriesMatch = aSeriesRegex.exec(text)) !== null) {
    const [shortSideMm, longSideMm] =
      A_SERIES_DIMENSIONS_MM[Number(aSeriesMatch[1])];
    addSize(createSize(shortSideMm / 10, longSideMm / 10));
  }

  const dimensionsRegex =
    /(\d+(?:\.\d+)?)\s*-?\s*(mm|cm|in(?:ch(?:es)?)?|")?\s*[x×]\s*(\d+(?:\.\d+)?)\s*-?\s*(mm|cm|in(?:ch(?:es)?)?|")?/gi;
  let dimensionsMatch: RegExpExecArray | null;
  while ((dimensionsMatch = dimensionsRegex.exec(text)) !== null) {
    const firstUnit = normalizeUnit(
      dimensionsMatch[2] || dimensionsMatch[4]
    );
    const secondUnit = normalizeUnit(
      dimensionsMatch[4] || dimensionsMatch[2]
    );
    const firstSide = Number(dimensionsMatch[1]);
    const secondSide = Number(dimensionsMatch[3]);

    if (
      !firstUnit ||
      !secondUnit ||
      !Number.isFinite(firstSide) ||
      !Number.isFinite(secondSide) ||
      firstSide <= 0 ||
      secondSide <= 0
    ) {
      continue;
    }

    addSize(
      createSize(
        toCentimeters(firstSide, firstUnit),
        toCentimeters(secondSide, secondUnit)
      )
    );
  }

  if (
    sizes.length === 0 &&
    /\bframes?\b/i.test(text)
  ) {
    const singleDimensionMatch = text.match(
      /(\d+(?:\.\d+)?)\s*-?\s*(mm|cm|in(?:ch(?:es)?)?|")/i
    );
    if (singleDimensionMatch) {
      const unit = normalizeUnit(singleDimensionMatch[2]);
      const side = Number(singleDimensionMatch[1]);
      if (unit && Number.isFinite(side) && side > 0) {
        addSize(
          createSize(toCentimeters(side, unit), toCentimeters(side, unit))
        );
      }
    }
  }

  return sizes;
}

function parseQuantity(item: string): {
  quantity: number;
  description: string;
} {
  const match = item.match(/^\s*(\d+)\s*(?:\*|×|x(?!\s*\d))\s*/i);
  const quantity = match ? Number(match[1]) : 1;

  if (!Number.isSafeInteger(quantity) || quantity <= 0 || !match) {
    return { quantity: 1, description: item };
  }

  return {
    quantity,
    description: item.slice(match[0].length),
  };
}

export function summarizeBoxContents(
  items: readonly string[],
  fallbackText = ""
): ProductBoxSummary {
  let totalPieces = 0;
  let posterCount = 0;
  let frameCount = 0;
  let totalLongSideCm = 0;
  let totalShortSideCm = 0;
  let hasDimensions = false;
  const sizes = new Set<string>();
  const nonEmptyItems = items.filter((item) => item.trim().length > 0);

  for (const item of nonEmptyItems) {
    const { quantity, description } = parseQuantity(item);
    const itemSizes = parseSizesFromText(description);
    totalPieces += quantity;

    if (/\bframes?\b/i.test(description)) {
      frameCount += quantity;
    } else if (/\b(?:poster|print)s?\b/i.test(description)) {
      posterCount += quantity;
    }

    for (const size of itemSizes) {
      hasDimensions = true;
      totalLongSideCm += size.longSideCm * quantity;
      totalShortSideCm += size.shortSideCm * quantity;
      sizes.add(size.key);
    }
  }

  if (!hasDimensions && fallbackText.trim()) {
    const fallbackSizes = parseSizesFromText(fallbackText);
    for (const size of fallbackSizes) {
      hasDimensions = true;
      totalLongSideCm += size.longSideCm;
      totalShortSideCm += size.shortSideCm;
      sizes.add(size.key);
    }

    if (nonEmptyItems.length === 0 && fallbackSizes.length > 0) {
      totalPieces = fallbackSizes.length;
      if (/\bframes?\b/i.test(fallbackText)) {
        frameCount = totalPieces;
      } else if (/\b(?:poster|print)s?\b/i.test(fallbackText)) {
        posterCount = totalPieces;
      }
    }
  }

  return {
    totalPieces,
    posterCount,
    frameCount,
    itemTypeCount: nonEmptyItems.length || sizes.size,
    sizeCount: sizes.size,
    totalLongSideCm: hasDimensions ? totalLongSideCm : null,
    totalShortSideCm: hasDimensions ? totalShortSideCm : null,
  };
}
