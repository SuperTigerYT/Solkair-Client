export type ThemeName = "Emerald" | "Crimson" | "Amethyst" | "Ocean" | "Sunset" | "Rose" | "Gold" | "Arctic" | "Indigo";

const names: Record<LauncherLocale, Record<ThemeName, string>> = {
  en: { Emerald: "Emerald", Crimson: "Crimson", Amethyst: "Amethyst", Ocean: "Ocean", Sunset: "Sunset", Rose: "Rose", Gold: "Gold", Arctic: "Arctic", Indigo: "Indigo" },
  es: { Emerald: "Esmeralda", Crimson: "Carmesí", Amethyst: "Amatista", Ocean: "Océano", Sunset: "Atardecer", Rose: "Rosa", Gold: "Dorado", Arctic: "Ártico", Indigo: "Índigo" },
  ja: { Emerald: "エメラルド", Crimson: "深紅", Amethyst: "アメジスト", Ocean: "海", Sunset: "夕焼け", Rose: "ローズ", Gold: "ゴールド", Arctic: "北極", Indigo: "インディゴ" },
  "zh-SG": { Emerald: "翡翠", Crimson: "深红", Amethyst: "紫水晶", Ocean: "海洋", Sunset: "日落", Rose: "玫瑰", Gold: "金色", Arctic: "极地", Indigo: "靛蓝" },
  fr: { Emerald: "Émeraude", Crimson: "Cramoisi", Amethyst: "Améthyste", Ocean: "Océan", Sunset: "Coucher de soleil", Rose: "Rose", Gold: "Or", Arctic: "Arctique", Indigo: "Indigo" },
  nl: { Emerald: "Smaragd", Crimson: "Karmozijn", Amethyst: "Amethist", Ocean: "Oceaan", Sunset: "Zonsondergang", Rose: "Roze", Gold: "Goud", Arctic: "Arctisch", Indigo: "Indigo" },
};

export function getThemeName(locale: LauncherLocale, theme: ThemeName): string {
  return names[locale][theme];
}
