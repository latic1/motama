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
