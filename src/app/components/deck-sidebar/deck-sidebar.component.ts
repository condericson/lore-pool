import { Component, inject, effect, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { DeckStateService } from '../../services/deck-state.service';
import { ManapoolService } from '../../services/manapool.service';
import { LoreCard } from '../../models/lore-card.model';

@Component({
  selector: 'app-deck-sidebar',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './deck-sidebar.component.html',
  styleUrl: './deck-sidebar.component.css'
})
export class DeckSidebarComponent {
  deckState = inject(DeckStateService);
  private manapool = inject(ManapoolService);

  isPurchasing = signal<boolean>(false);

  constructor() {
    effect(() => {
      console.log('[DeckSidebar] Commander Signal Updated:', this.deckState.commander()?.card?.name);
      console.log('[DeckSidebar] Deck Signal Updated:', this.deckState.loreDeck().length, 'cards');
      console.log('[DeckSidebar] Total Cents Signal Updated:', this.deckState.totalCents());
    });
  }

  onPurchaseClick() {
    if (this.isPurchasing()) return;

    this.isPurchasing.set(true);

    // Collect all cards in the deck + commander
    const allCards: LoreCard[] = [...this.deckState.loreDeck()];
    const comm = this.deckState.commander();
    if (comm && !allCards.some(c => c.card.id === comm.card.id)) {
      allCards.unshift(comm);
    }

    // Filter to items that have a ManaPool inventory ID
    const lineItems = allCards
      .filter(c => !!c.manapoolInventoryId)
      .map(c => ({
        inventory_id: c.manapoolInventoryId!,
        quantity_selected: 1 // For commander decks, default to 1 per card
      }));

    if (lineItems.length === 0) {
      alert('None of the cards in your deck have ManaPool listings yet! Please wait for prices to load or refine your finish/quality filters.');
      this.isPurchasing.set(false);
      return;
    }

    console.log('[DeckSidebar] Creating pending order for', lineItems.length, 'items');

    this.manapool.createPendingOrder(lineItems).subscribe({
      next: (res) => {
        if (res && res.id) {
          // Instead of redirecting, show an alert with the order details
          const message = `✨ Pending Order Created Successfully!\n\n` +
                          `Order ID: ${res.id}\n` +
                          `Status: ${res.status?.toUpperCase() || 'PENDING'}\n\n` +
                          `Your order has been saved to ManaPool. Redirecting is currently disabled per request.`;
          
          console.log('[DeckSidebar] Order Success:', res);
          alert(message);
          this.isPurchasing.set(false);
        } else {
          console.error('[DeckSidebar] Order response missing ID:', res);
          alert('Failed to initiate checkout. Please try again or check the console.');
          this.isPurchasing.set(false);
        }
      },
      error: (err) => {
        console.error('[DeckSidebar] Pending order failed:', err);
        const detail = err.error?.details?.message || err.message;
        alert(`Failed to create order on ManaPool: ${detail}`);
        this.isPurchasing.set(false);
      }
    });
  }
}
