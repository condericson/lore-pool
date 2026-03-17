import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CharacterSearchComponent } from './components/character-search/character-search.component';
import { DeckViewComponent } from './components/deck-view/deck-view.component';
import { DeckSidebarComponent } from './components/deck-sidebar/deck-sidebar.component';
import { ScryfallCard } from './models/scryfall-card.model';
import { ScryfallService } from './services/scryfall.service';
import { ManapoolService } from './services/manapool.service';
import { DeckStateService } from './services/deck-state.service';
import { PricePreference } from './models/lore-card.model';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, CharacterSearchComponent, DeckViewComponent, DeckSidebarComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected deckState = inject(DeckStateService);
  private scryfallService = inject(ScryfallService);
  private manapoolService = inject(ManapoolService);

  errorMsg = '';

  onCharacterSelected(character: ScryfallCard): void {
    this.errorMsg = '';
    this.deckState.isSearching.set(true);
    
    // Clear previous results but keep the deck
    this.deckState.setLoreResults([]);

    this.scryfallService.loreSearch(character).subscribe({
      next: (cards) => {
        this.deckState.setLoreResults(cards);
        this.deckState.isSearching.set(false);

        if (cards.length === 0) {
          this.errorMsg = 'No lore cards found for this character.';
          return;
        }

        this.refreshPrices();
      },
      error: () => {
        this.deckState.isSearching.set(false);
        this.errorMsg = 'Failed to load lore cards.';
      },
    });
  }

  refreshPrices(): void {
    const results = this.deckState.loreResults();
    const deck = this.deckState.loreDeck();
    const comm = this.deckState.commander();
    
    // Collect all unique IDs to price
    const ids = new Set<string>();
    results.forEach(c => ids.add(c.card.id));
    deck.forEach(c => ids.add(c.card.id));
    if (comm) ids.add(comm.card.id);

    if (ids.size === 0) {
      this.deckState.isPricingLoading.set(false);
      return;
    }

    this.deckState.isPricingLoading.set(true);
    const prefs = this.deckState.pricePreferences();

    this.manapoolService.getPricesForCards(Array.from(ids), prefs.quality, prefs.finish).subscribe({
      next: (priceMap) => {
        this.deckState.enrichResultsWithPrices(priceMap);
        this.deckState.isPricingLoading.set(false);
      },
      error: () => {
        this.deckState.isPricingLoading.set(false);
      },
    });
  }

  onPreferenceChange(key: keyof PricePreference, value: any): void {
    this.deckState.updatePreferences({ [key]: value });
    this.refreshPrices(); // Re-fetch prices with new preferences
  }
}
