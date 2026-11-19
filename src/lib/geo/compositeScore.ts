export interface ScorableItem {
  medianPrice: number | null;
  yoyChange: number | null;
  seifaDecile?: number | null;
  irsadDecile?: number | null;
  dataStatus?: string;
}

/**
 * Market feasibility analysis weights:
 * - 40% YoY Growth (Capital growth momentum)
 * - 30% IRSAD Decile (Socio-economic advantage and regional purchasing power)
 * - 30% Median Price (Capital asset valuation / market benchmark)
 */
export const COMPOSITE_WEIGHTS = {
  yoy: 0.4,
  irsad: 0.3,
  price: 0.3,
};

/**
 * Calculates composite feasibility scores (0 - 100) for a collection of items (States or Suburbs).
 * Uses Min-Max feature scaling on each variable.
 */
export function calculateCompositeScores<T extends ScorableItem>(
  items: T[],
  weights = COMPOSITE_WEIGHTS,
): Map<T, number> {
  const scores = new Map<T, number>();

  const validItems = items.filter(
    (item) =>
      item.dataStatus !== "not_published" &&
      item.medianPrice != null &&
      item.medianPrice > 0,
  );

  if (validItems.length === 0) {
    items.forEach((item) => scores.set(item, 0));
    return scores;
  }

  const prices = validItems.map((it) => it.medianPrice as number);
  const yoys = validItems.map((it) => it.yoyChange ?? 0);
  const irsads = validItems.map((it) => it.seifaDecile ?? it.irsadDecile ?? 5);

  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const minYoY = Math.min(...yoys);
  const maxYoY = Math.max(...yoys);
  const minIrsad = Math.min(...irsads);
  const maxIrsad = Math.max(...irsads);

  for (const item of items) {
    if (
      item.dataStatus === "not_published" ||
      item.medianPrice == null ||
      item.medianPrice <= 0
    ) {
      scores.set(item, -1);
      continue;
    }

    const normPrice =
      maxPrice > minPrice
        ? ((item.medianPrice - minPrice) / (maxPrice - minPrice)) * 100
        : 50;
    const normYoY =
      maxYoY > minYoY
        ? (((item.yoyChange ?? 0) - minYoY) / (maxYoY - minYoY)) * 100
        : 50;
    const itemIrsad = item.seifaDecile ?? item.irsadDecile ?? 5;
    const normIrsad =
      maxIrsad > minIrsad
        ? ((itemIrsad - minIrsad) / (maxIrsad - minIrsad)) * 100
        : 50;

    const compositeScore = Number(
      (
        weights.yoy * normYoY +
        weights.irsad * normIrsad +
        weights.price * normPrice
      ).toFixed(2),
    );

    scores.set(item, compositeScore);
  }

  return scores;
}
