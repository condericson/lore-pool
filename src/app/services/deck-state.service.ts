import { Injectable, computed, signal, inject } from '@angular/core';
import { LoreCard, PricePreference } from '../models/lore-card.model';
import { ManapoolService } from './manapool.service';

const STORAGE_KEY = 'lore-deck-state';

interface PersistedState {
  loreDeck: LoreCard[];
  commander: LoreCard | null;
  pricePreferences: PricePreference;
}

@Injectable({ providedIn: 'root' })
export class DeckStateService {
  private manapool = inject(ManapoolService);
  private initialState = this.loadFromStorage();

  // ── Lore Search Results (browseable) ──────────────────────────────────────
  loreResults = signal<LoreCard[]>([]);

  // ── Explicitly Added Deck Cards ───────────────────────────────────────────
  loreDeck = signal<LoreCard[]>(this.initialState.loreDeck);

  // ── UI State ──────────────────────────────────────────────────────────────
  commander = signal<LoreCard | null>(this.initialState.commander);
  pricePreferences = signal<PricePreference>(this.initialState.pricePreferences);

  isSearching = signal<boolean>(false);
  isPricingLoading = signal<boolean>(false);

  // ── Computed ──────────────────────────────────────────────────────────────
  totalCents = computed(() => {
    const deck = this.loreDeck();
    const comm = this.commander();
    let total = deck.reduce((sum, c) => sum + (c.manapoolPriceCents ?? 0), 0);
    if (comm && !deck.some(c => c.card.id === comm.card.id)) {
      total += comm.manapoolPriceCents ?? 0;
    }
    return total;
  });

  deckSize = computed(() => this.loreDeck().length + (this.commander() ? 1 : 0));

  pricedCardCount = computed(
    () => this.loreResults().filter(c => c.manapoolPriceCents != null).length,
  );

  // ── Actions ───────────────────────────────────────────────────────────────
  setLoreResults(cards: LoreCard[]): void {
    this.loreResults.set(cards);
  }

  setCommander(card: LoreCard | null): void {
    console.log('[DeckState] Setting commander:', card?.card?.name);
    this.commander.set(card);
    if (card) {
      // Only remove from deck, NOT from commander (avoid circular clearing)
      this.loreDeck.update(deck => deck.filter(c => c.card.id !== card.card.id));
    }
    this.persist();
  }

  addCard(card: LoreCard): void {
    const comm = this.commander();
    if (comm?.card.id === card.card.id) {
      console.log('[DeckState] Card is already commander, skipping add');
      return;
    }

    console.log('[DeckState] Adding card to deck:', card.card.name);
    this.loreDeck.update(deck => {
      if (deck.some(c => c.card.id === card.card.id)) {
        console.log('[DeckState] Card already in deck');
        return deck;
      }
      return [...deck, { ...card, addedAt: Date.now() }];
    });
    this.persist();
  }

  removeCard(scryfallId: string): void {
    console.log('[DeckState] Removing card everywhere:', scryfallId);
    this.loreDeck.update(deck => deck.filter(c => c.card.id !== scryfallId));
    if (this.commander()?.card.id === scryfallId) {
      this.commander.set(null);
    }
    this.persist();
  }

  toggleCard(card: LoreCard): void {
    if (this.isInDeck(card.card.id)) {
      this.removeCard(card.card.id);
    } else {
      this.addCard(card);
    }
  }

  isInDeck(scryfallId: string): boolean {
    return (
      this.loreDeck().some(c => c.card.id === scryfallId) ||
      this.commander()?.card.id === scryfallId
    );
  }

  updatePreferences(prefs: Partial<PricePreference>): void {
    this.pricePreferences.update(p => ({ ...p, ...prefs }));
    this.persist();
  }

  enrichResultsWithPrices(prices: Map<string, any>): void {
    const updateCard = (c: LoreCard) => {
      const price = prices.get(c.card.id);
      const inventoryId = prices.get(`${c.card.id}_inventory_id`);
      return {
        ...c,
        manapoolPriceCents: typeof price === 'number' ? price : c.manapoolPriceCents,
        manapoolInventoryId: typeof inventoryId === 'string' ? inventoryId : c.manapoolInventoryId
      };
    };

    this.loreResults.update(cards => cards.map(updateCard));
    this.loreDeck.update(deck => deck.map(updateCard));
    
    const comm = this.commander();
    if (comm && (prices.has(comm.card.id) || prices.has(`${comm.card.id}_inventory_id`))) {
      this.commander.set(updateCard(comm));
    }
    this.persist();
  }

  clearAll(): void {
    this.loreResults.set([]);
    this.loreDeck.set([]);
    this.commander.set(null);
    this.persist();
  }

  refreshPrices(): void {
    const allIds = [
      ...this.loreDeck().map(c => c.card.id),
      ...(this.commander() ? [this.commander()!.card.id] : []),
    ];

    if (allIds.length === 0) {
      console.log('[DeckState] No cards to price');
      this.isPricingLoading.set(false);
      return;
    }

    this.isPricingLoading.set(true);
    const prefs = this.pricePreferences();

    this.manapool.getPricesForCards(allIds, prefs.quality, prefs.finish).subscribe({
      next: (priceMap: Map<string, any>) => {
        console.log('[DeckState] Update prices received for', priceMap.size, 'keys');
        this.enrichResultsWithPrices(priceMap);
        this.isPricingLoading.set(false);
      },
      error: (err: any) => {
        console.error('[DeckState] Price refresh failed', err);
        this.isPricingLoading.set(false);
      },
    });
  }

  // ── Persistence ───────────────────────────────────────────────────────────
  private persist(): void {
    try {
      const state: PersistedState = {
        loreDeck: this.loreDeck(),
        commander: this.commander(),
        pricePreferences: this.pricePreferences(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('[DeckState] Persistence failed', e);
    }
  }

  private loadFromStorage(): PersistedState {
    const defaultState: PersistedState = {
      loreDeck: [],
      commander: null,
      pricePreferences: { quality: 'NM', finish: 'NON' },
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...defaultState, ...JSON.parse(raw) } : defaultState;
    } catch {
      return defaultState;
    }
  }
}
