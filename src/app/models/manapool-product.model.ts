/** Typed from the ManaPool swagger lookupSinglesResponse schema */
export interface ManapoolListing {
  price_cents: number;
  condition_id: 'NM' | 'LP' | 'MP' | 'HP' | 'DMG';
  finish_id: 'NF' | 'FO' | 'EF';
  quantity: number;
  seller_id: string;
  seller_username: string;
}

export interface ManapoolProduct {
  product_id: string;
  scryfall_id: string;
  name: string;
  set: string;
  number: string;
  language_id: string;
  uri?: string;
  listings: ManapoolListing[];
}

export interface ManapoolSinglesResponse {
  data: ManapoolProduct[];
}

/** Shape returned by our Node backend /api/products/singles */
export interface BackendPriceResponse {
  prices: Record<string, number | string>; // id → priceCents, id_url → buyUrl
}
