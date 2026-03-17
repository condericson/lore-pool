import { Component, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { DeckStateService } from '../../services/deck-state.service';
import { LoreCard, LoreConnection } from '../../models/lore-card.model';

@Component({
  selector: 'app-deck-view',
  standalone: true,
  imports: [CommonModule, CurrencyPipe],
  templateUrl: './deck-view.component.html',
  styleUrl: './deck-view.component.css',
})
export class DeckViewComponent {
  deckService = inject(DeckStateService);

  skeletonItems = Array(8).fill(0);
  expandedCard = signal<LoreCard | null>(null);

  add(card: LoreCard): void {
    this.deckService.addCard(card);
  }

  remove(id: string): void {
    this.deckService.removeCard(id);
  }

  toggleCard(card: LoreCard): void {
    this.deckService.toggleCard(card);
  }

  setAsCommander(card: LoreCard): void {
    this.deckService.setCommander(card);
  }

  formatPrice(cents: number | null | undefined): string {
    if (cents == null) return '—';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  }

  getArt(item: LoreCard): string | null {
    return item.card.image_uris?.normal || item.card.card_faces?.[0]?.image_uris?.normal || null;
  }

  badgeClass(conn: LoreConnection): string {
    const classes: Record<string, string> = {
      Name: 'badge-name',
      'Appears in Art': 'badge-art',
      'Flavor Text': 'badge-flavor',
      'Story Spotlight': 'badge-spotlight',
    };
    return classes[conn] || '';
  }

  badgeIcon(conn: LoreConnection): string {
    const icons: Record<string, string> = {
      Name: '📜',
      'Appears in Art': '🎨',
      'Flavor Text': '✍️',
      'Story Spotlight': '🎬',
    };
    return icons[conn] || '✨';
  }

  showLarge(card: LoreCard): void {
    this.expandedCard.set(card);
  }

  closeLarge(): void {
    this.expandedCard.set(null);
  }
}
