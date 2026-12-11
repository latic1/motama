// Delivery zones as checkout sees them, and how a delivery charge is worked
// out. Used by the browser (to show the charge) and by the server (to charge
// it), so both always agree. Amounts are in pesewas.

export type ShopZone = {
  id: string;
  name: string;
  abroad: boolean;
  /** Ghana regions, or countries for zones abroad. */
  places: string[];
  pricePesewas: number;
  freeOverPesewas: number | null;
  time: string;
  /** Import duties added for zones abroad, as a percentage of the items. */
  dutiesPercent: number;
};

/** The zone that delivers to an address: by region in Ghana, by country abroad. */
export function zoneFor(zones: ShopZone[], country: string, region: string) {
  const c = country.trim().toLowerCase();
  if (c === "ghana") return zones.find((z) => !z.abroad && z.places.includes(region));
  return zones.find((z) => z.abroad && z.places.some((p) => p.trim().toLowerCase() === c));
}

/** Delivery and import duties for an order's items in a zone. */
export function deliveryCharge(zone: ShopZone, itemsPesewas: number) {
  const free = zone.freeOverPesewas !== null && itemsPesewas >= zone.freeOverPesewas;
  return {
    deliveryPesewas: free ? 0 : zone.pricePesewas,
    dutiesPesewas: zone.abroad ? Math.round((itemsPesewas * zone.dutiesPercent) / 100) : 0,
  };
}

/** Countries checkout can deliver to: Ghana (if any zone covers it) and those abroad. */
export function deliveryCountries(zones: ShopZone[]) {
  const abroad = zones
    .filter((z) => z.abroad)
    .flatMap((z) => z.places.map((p) => p.trim()))
    .filter(Boolean);
  const list = [...new Set(abroad)].sort((a, b) => a.localeCompare(b));
  return zones.some((z) => !z.abroad && z.places.length) ? ["Ghana", ...list.filter((c) => c !== "Ghana")] : list;
}
