export interface ScryfallCard {
  id: string;
  name: string;
  type_line: string;
  oracle_text?: string;
  flavor_text?: string;
  set: string;
  set_name: string;
  rarity: string;
  cmc: number;
  mana_cost?: string;
  colors?: string[];
  color_identity?: string[];
  image_uris?: {
    small: string;
    normal: string;
    large: string;
    art_crop: string;
    border_crop: string;
  };
  // Double-faced cards
  card_faces?: Array<{
    name: string;
    oracle_text?: string;
    flavor_text?: string;
    image_uris?: {
      small: string;
      normal: string;
      large: string;
      art_crop: string;
      border_crop: string;
    };
  }>;
}

export interface ScryfallSearchResponse {
  object: string;
  total_cards: number;
  has_more: boolean;
  next_page?: string;
  data: ScryfallCard[];
}
