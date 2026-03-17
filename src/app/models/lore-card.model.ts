import { ScryfallCard } from './scryfall-card.model';

export type LoreConnection = 'Name' | 'Appears in Art' | 'Flavor Text' | 'Story Spotlight';

export interface LoreCard {
  card: ScryfallCard;
  loreConnections: LoreConnection[];
  manapoolPriceCents?: number;
  manapoolUrl?: string;
  manapoolProductId?: string; // The ManaPool internal ID for the card
  manapoolInventoryId?: string; // The specific variant/inventory ID for checkout
  addedAt: number;                      // Timestamp for ordering / deduplication
  isCommander?: boolean;               // New flag for commander status
}

export interface PricePreference {
  quality: 'NM' | 'LP' | 'ANY';
  finish: 'NON' | 'FO' | 'ANY';
}
