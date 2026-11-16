import { AustraliaState, SuburbLeaderboardItem } from "@/types/market";

export interface AustralianStateStat {
  code: Exclude<AustraliaState, "All Australia">;
  name: string;
  medianPrice: number;
  yoyChange: number | null;
  irsadDecile: number;
  suburbCount: number;
  rank: number;
}

export const AUSTRALIAN_STATE_BENCHMARKS: Array<{
  code: Exclude<AustraliaState, "All Australia">;
  name: string;
  defaultPrice: number;
  defaultYoy: number;
  defaultIrsad: number;
}> = [
  { code: "ACT", name: "Australian Capital Territory", defaultPrice: 1070000, defaultYoy: 1.6, defaultIrsad: 9 },
  { code: "NSW", name: "New South Wales", defaultPrice: 1040000, defaultYoy: 5.1, defaultIrsad: 8 },
  { code: "WA", name: "Western Australia", defaultPrice: 890000, defaultYoy: 18.2, defaultIrsad: 7 },
  { code: "QLD", name: "Queensland", defaultPrice: 870000, defaultYoy: 12.1, defaultIrsad: 7 },
  { code: "SA", name: "South Australia", defaultPrice: 853000, defaultYoy: 9.4, defaultIrsad: 6 },
  { code: "VIC", name: "Victoria", defaultPrice: 770000, defaultYoy: 3.4, defaultIrsad: 7 },
  { code: "NT", name: "Northern Territory", defaultPrice: 728000, defaultYoy: 16.4, defaultIrsad: 5 },
  { code: "TAS", name: "Tasmania", defaultPrice: 655000, defaultYoy: 9.3, defaultIrsad: 5 },
];

export function computeAustralianStateStats(
  suburbs: SuburbLeaderboardItem[],
): AustralianStateStat[] {
  const list = AUSTRALIAN_STATE_BENCHMARKS.map((st) => {
    const subsInState = suburbs.filter(
      (s) => s.state === st.code && s.medianPrice != null && s.medianPrice > 0,
    );

    let medianPrice = st.defaultPrice;
    let yoyChange: number | null = st.defaultYoy;
    let irsadDecile = st.defaultIrsad;

    if (subsInState.length > 0) {
      const sortedPrices = subsInState
        .map((s) => s.medianPrice!)
        .sort((a, b) => a - b);
      const mid = Math.floor(sortedPrices.length / 2);
      medianPrice =
        sortedPrices.length % 2 !== 0
          ? sortedPrices[mid]!
          : Math.round((sortedPrices[mid - 1]! + sortedPrices[mid]!) / 2);

      const validYoys = subsInState
        .map((s) => s.yoyChange)
        .filter((y): y is number => y != null);
      if (validYoys.length > 0) {
        yoyChange = Number(
          (validYoys.reduce((a, b) => a + b, 0) / validYoys.length).toFixed(1),
        );
      }

      const validIrsad = subsInState
        .map((s) => s.seifaDecile)
        .filter((d): d is number => d != null);
      if (validIrsad.length > 0) {
        irsadDecile = Math.round(
          validIrsad.reduce((a, b) => a + b, 0) / validIrsad.length,
        );
      }
    }

    return {
      code: st.code,
      name: st.name,
      medianPrice,
      yoyChange,
      irsadDecile,
      suburbCount: subsInState.length,
      rank: 0,
    };
  });

  list.sort((a, b) => b.medianPrice - a.medianPrice);

  return list.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}
