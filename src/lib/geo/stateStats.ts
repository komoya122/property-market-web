import { AustraliaState, SuburbLeaderboardItem } from "@/types/market";
import { calculateCompositeScores } from "./compositeScore";

export interface AustralianStateStat {
  code: Exclude<AustraliaState, "All Australia">;
  name: string;
  medianPrice: number;
  yoyChange: number | null;
  irsadDecile: number;
  suburbCount: number;
  rank: number;
  compositeScore?: number;
}

/** Daftar state Australia — hanya digunakan untuk mapping nama, bukan sebagai fallback nilai */
export const AUSTRALIAN_STATE_BENCHMARKS: Array<{
  code: Exclude<AustraliaState, "All Australia">;
  name: string;
}> = [
  { code: "ACT", name: "Australian Capital Territory" },
  { code: "NSW", name: "New South Wales" },
  { code: "WA", name: "Western Australia" },
  { code: "QLD", name: "Queensland" },
  { code: "SA", name: "South Australia" },
  { code: "VIC", name: "Victoria" },
  { code: "NT", name: "Northern Territory" },
  { code: "TAS", name: "Tasmania" },
];

/**
 * Menghitung statistik per state dari data suburb yang ada.
 * Hanya mengembalikan state yang memiliki data suburb dari database.
 * State tanpa data (saat DB mati / data kosong) tidak akan diinclude.
 */
export function computeAustralianStateStats(
  suburbs: SuburbLeaderboardItem[],
): AustralianStateStat[] {
  if (suburbs.length === 0) return [];

  const list: AustralianStateStat[] = [];

  for (const st of AUSTRALIAN_STATE_BENCHMARKS) {
    const subsInState = suburbs.filter(
      (s) => s.state === st.code && s.medianPrice != null && s.medianPrice > 0,
    );

    // Hitung rata-rata (average) dari median price seluruh suburb di state ini
    const validPrices = subsInState.map((s) => s.medianPrice!);
    const medianPrice =
      validPrices.length > 0
        ? Math.round(validPrices.reduce((a, b) => a + b, 0) / validPrices.length)
        : 0;

    const validYoys = subsInState
      .map((s) => s.yoyChange)
      .filter((y): y is number => y != null);
    const yoyChange =
      validYoys.length > 0
        ? Number((validYoys.reduce((a, b) => a + b, 0) / validYoys.length).toFixed(1))
        : null;

    const validIrsad = subsInState
      .map((s) => s.seifaDecile)
      .filter((d): d is number => d != null);
    const irsadDecile =
      validIrsad.length > 0
        ? Math.round(validIrsad.reduce((a, b) => a + b, 0) / validIrsad.length)
        : 0;

    list.push({
      code: st.code,
      name: st.name,
      medianPrice,
      yoyChange,
      irsadDecile,
      suburbCount: subsInState.length,
      rank: 0,
    });
  }

  // Hitung Composite Score untuk penentuan peringkat analisa kelayakan
  const scoreMap = calculateCompositeScores(list);
  const scoredList = list.map((item) => ({
    ...item,
    compositeScore: scoreMap.get(item) ?? 0,
  }));

  // Urutkan berdasarkan Composite Score tertinggi -> terendah
  scoredList.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) {
      return b.compositeScore - a.compositeScore;
    }
    return b.medianPrice - a.medianPrice;
  });

  return scoredList.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}
