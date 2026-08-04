// Approximate country centroids (lat, lng) used to place Carbonmark projects,
// which are returned with a country but no coordinates.
export const COUNTRY_CENTROIDS: Record<string, [number, number]> = {
  Brazil: [-10.3, -53.2], Peru: [-9.2, -75.0], Colombia: [4.1, -72.9], Ecuador: [-1.4, -78.2],
  Bolivia: [-16.3, -63.6], Chile: [-35.7, -71.5], Argentina: [-35.4, -65.2], Uruguay: [-32.8, -56.0],
  Paraguay: [-23.4, -58.4], Guatemala: [15.5, -90.3], Honduras: [14.8, -86.6], Nicaragua: [12.9, -85.2],
  "Costa Rica": [9.7, -84.1], Panama: [8.5, -80.1], Mexico: [23.6, -102.5], "United States": [39.8, -98.6],
  "United States of America": [39.8, -98.6], Canada: [56.1, -106.3], Belize: [17.2, -88.7],
  "Dominican Republic": [18.7, -70.2], Haiti: [19.0, -72.3], Jamaica: [18.1, -77.3], Cuba: [21.5, -79.5],
  Guyana: [4.9, -58.9], Suriname: [4.0, -56.0], Venezuela: [6.4, -66.6],
  Kenya: [0.2, 37.9], Tanzania: [-6.4, 34.9], Uganda: [1.4, 32.3], Rwanda: [-1.9, 29.9],
  Ethiopia: [9.1, 40.5], Ghana: [7.9, -1.0], Nigeria: [9.1, 8.7], Cameroon: [7.4, 12.4],
  "Democratic Republic of the Congo": [-4.0, 21.8], Congo: [-0.2, 15.8], Zambia: [-13.1, 27.9],
  Zimbabwe: [-19.0, 29.2], Malawi: [-13.3, 34.3], Mozambique: [-18.7, 35.5], "South Africa": [-30.6, 22.9],
  Madagascar: [-18.8, 46.9], Senegal: [14.5, -14.5], "Ivory Coast": [7.5, -5.5], "Côte d'Ivoire": [7.5, -5.5],
  Morocco: [31.8, -7.1], Egypt: [26.8, 30.8], Namibia: [-22.9, 18.5], Botswana: [-22.3, 24.7],
  India: [22.4, 78.9], China: [35.9, 104.2], Indonesia: [-2.5, 118.0], Malaysia: [4.2, 101.9],
  Thailand: [15.9, 100.9], Vietnam: [14.1, 108.3], Cambodia: [12.6, 104.9], Laos: [19.9, 102.5],
  Myanmar: [21.9, 95.9], Philippines: [12.9, 121.8], Japan: [36.2, 138.3], "South Korea": [35.9, 127.8],
  Bangladesh: [23.7, 90.4], Nepal: [28.4, 84.1], Pakistan: [30.4, 69.3], "Sri Lanka": [7.9, 80.8],
  Turkey: [39.0, 35.2], Kazakhstan: [48.0, 66.9], Mongolia: [46.9, 103.8], "Papua New Guinea": [-6.3, 143.9],
  Australia: [-25.3, 133.8], "New Zealand": [-40.9, 174.9], Fiji: [-17.7, 178.1],
  "United Kingdom": [55.4, -3.4], Ireland: [53.4, -8.2], France: [46.2, 2.2], Spain: [40.5, -3.7],
  Portugal: [39.4, -8.2], Germany: [51.2, 10.5], Italy: [41.9, 12.6], Netherlands: [52.1, 5.3],
  Poland: [51.9, 19.1], Romania: [45.9, 25.0], Sweden: [60.1, 18.6], Finland: [61.9, 25.7],
  Norway: [60.5, 8.5], Estonia: [58.6, 25.0], Ukraine: [48.4, 31.2], Russia: [61.5, 105.3],
};

export function centroidFor(country: string | null | undefined): [number, number] | null {
  if (!country) return null;
  return COUNTRY_CENTROIDS[country] ?? COUNTRY_CENTROIDS[country.trim()] ?? null;
}

/** Deterministic small offset so projects in the same country don't overlap. */
export function jitter(seed: string, amount = 1.8): [number, number] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  const a = ((h % 1000) / 1000 - 0.5) * 2 * amount;
  const b = (((h >>> 10) % 1000) / 1000 - 0.5) * 2 * amount;
  return [a, b];
}
