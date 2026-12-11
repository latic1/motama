// Women's body measurements with UK/US size conversions.
// [label, UK, US, bust in/cm, waist in/cm, hips in/cm]
export type SizeRow = {
  label: string;
  uk: string;
  us: string;
  bust: [number, number];
  waist: [number, number];
  hips: [number, number];
};

export const sizeChart: SizeRow[] = [
  { label: "XS", uk: "UK 4", us: "US 0", bust: [30, 76], waist: [24, 61], hips: [34, 87] },
  { label: "XS", uk: "UK 6", us: "US 2", bust: [32, 81], waist: [26, 66], hips: [36, 92] },
  { label: "Small", uk: "UK 8", us: "US 4", bust: [34, 87], waist: [28, 71], hips: [38, 97] },
  { label: "Small", uk: "UK 10", us: "US 6", bust: [36, 92], waist: [30, 77], hips: [40, 102] },
  { label: "Medium", uk: "UK 12", us: "US 8", bust: [38, 97], waist: [32, 82], hips: [42, 107] },
  { label: "Medium", uk: "UK 14", us: "US 10", bust: [40, 102], waist: [34, 87], hips: [44, 112] },
  { label: "Large", uk: "UK 16", us: "US 12", bust: [42, 107], waist: [36, 92], hips: [46, 117] },
  { label: "Large", uk: "UK 18", us: "US 14", bust: [44, 112], waist: [38, 97], hips: [48, 122] },
  { label: "XLarge", uk: "UK 20", us: "US 16", bust: [46, 117], waist: [40, 102], hips: [50, 127] },
  { label: "XLarge", uk: "UK 22", us: "US 18", bust: [48, 122], waist: [42, 107], hips: [52, 132] },
  { label: "XXLarge", uk: "UK 24", us: "US 20", bust: [50, 127], waist: [44, 112], hips: [54, 137] },
];

export const measuringTips = [
  { name: "Bust", how: "Measure around the fullest part of your chest, keeping the tape level." },
  { name: "Waist", how: "Measure around your natural waistline, the narrowest part of your torso." },
  { name: "Hips", how: "Stand with feet together and measure around the fullest part of your hips." },
];

// SAMPLE men's body measurements, from common UK sizing: confirm against your
// own patterns before launch. UK and US men's sizes are both the chest size in
// inches. `bust` holds the chest measurement, so both charts share one shape.
export const menSizeChart: SizeRow[] = [
  { label: "XS", uk: "UK 34", us: "US 34", bust: [34, 86], waist: [28, 71], hips: [34, 86] },
  { label: "Small", uk: "UK 36", us: "US 36", bust: [36, 91], waist: [30, 76], hips: [36, 91] },
  { label: "Medium", uk: "UK 38", us: "US 38", bust: [38, 97], waist: [32, 81], hips: [38, 97] },
  { label: "Medium", uk: "UK 40", us: "US 40", bust: [40, 102], waist: [34, 86], hips: [40, 102] },
  { label: "Large", uk: "UK 42", us: "US 42", bust: [42, 107], waist: [36, 91], hips: [42, 107] },
  { label: "XLarge", uk: "UK 44", us: "US 44", bust: [44, 112], waist: [38, 97], hips: [44, 112] },
  { label: "XXLarge", uk: "UK 46", us: "US 46", bust: [46, 117], waist: [40, 102], hips: [46, 117] },
];

export const menMeasuringTips = [
  { name: "Chest", how: "Measure around the fullest part of your chest, under your arms, keeping the tape level." },
  { name: "Waist", how: "Measure around your natural waistline, just above your hip bones." },
  { name: "Hips", how: "Stand with feet together and measure around the fullest part of your seat." },
];

export type ChartId = "women" | "men";

/** Everything a page needs to show one size chart. */
export const sizeCharts: Record<
  ChartId,
  { title: string; rows: SizeRow[]; tips: typeof measuringTips; measures: [string, string, string] }
> = {
  women: { title: "Women", rows: sizeChart, tips: measuringTips, measures: ["Bust", "Waist", "Hips"] },
  men: { title: "Men", rows: menSizeChart, tips: menMeasuringTips, measures: ["Chest", "Waist", "Hips"] },
};
