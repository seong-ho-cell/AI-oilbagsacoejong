
export const brandLogos: Record<string, string> = {
  'Mobil 1': '🔴', // Red circle for Mobil
  'Castrol': '🟢', // Green for Castrol
  'Shell': '🟡', // Yellow shell
  'Total': '🔵', // Blue for Total
  'Liqui Moly': '⚫', // Black for Liqui Moly
  'Motul': '🔴', // Red for Motul
  'SK ZIC': '🟠', // Orange for SK
  'GS칼텍스': '🔵', // Blue for GS Caltex
  'S-Oil': '🟢', // Green for S-Oil
  'Idemitsu': '🟣', // Purple for Idemitsu
  'Valvoline': '🟠', // Orange for Valvoline
  'Pennzoil': '🟡', // Yellow for Pennzoil
  'Fuchs': '🔴', // Red for Fuchs
  'Elf': '🟢', // Green for Elf
  'BMW': '🔵', // Blue for BMW
  'Mercedes-Benz': '⚪', // Silver/White for Mercedes
  'Audi': '🔴', // Red for Audi
  'Porsche': '🟡', // Yellow for Porsche
  'Eneos': '🔵', // Blue for Eneos
  'Petronas': '🟢', // Green for Petronas
  'Repsol': '🟠', // Orange for Repsol
  'Ravenol': '🔵', // Blue for Ravenol
  'Red Line': '🔴', // Red for Red Line
  'Lucas Oil': '🟢', // Green for Lucas
  'Hyundai XTeer': '🔵', // Blue for Hyundai
  'Chevron': '🔵' // Blue for Chevron
};

export const getBrandLogo = (brandName: string): string => {
  return brandLogos[brandName] || '⚪'; // Default to white circle
};
