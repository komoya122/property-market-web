export type ProfileUser = {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: string;
};

export type ProfilePreferences = {
  defaultState: string | null;
  defaultPropertyType: "houses" | "units";
  theme: "light" | "dark";
};

export type ProfileWatchlistItem = {
  id: number;
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  stateName: string;
  housesMedianPrice: number | null;
  unitsMedianPrice: number | null;
  yoyChange: number | null;
};
