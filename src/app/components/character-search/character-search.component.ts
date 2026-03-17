import {
  Component,
  EventEmitter,
  Output,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { ScryfallService } from '../../services/scryfall.service';
import { ScryfallCard } from '../../models/scryfall-card.model';

@Component({
  selector: 'app-character-search',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule
  ],
  templateUrl: './character-search.component.html',
  styleUrl: './character-search.component.css',
})
export class CharacterSearchComponent {
  @Output() characterSelected = new EventEmitter<ScryfallCard>();

  private scryfallService = inject(ScryfallService);
  private search$ = new Subject<string>();

  query = '';
  results = signal<ScryfallCard[]>([]);
  isLoading = signal(false);

  constructor() {
    this.search$
      .pipe(
        debounceTime(350),
        distinctUntilChanged(),
        switchMap(q => {
          if (!q.trim()) {
             this.isLoading.set(false);
             return [];
          }
          this.isLoading.set(true);
          return this.scryfallService.searchCharacters(q);
        }),
      )
      .subscribe(cards => {
        this.results.set(cards.slice(0, 12));
        this.isLoading.set(false);
      });
  }

  onQueryChange(value: string): void {
    if (value.length < 2) {
      this.results.set([]);
      return;
    }
    this.search$.next(value);
  }

  onSelect(card: ScryfallCard): void {
    this.characterSelected.emit(card);
    // Persist the query for the character, but clear options
    this.query = card.name;
    this.results.set([]);
  }

  getArt(card: ScryfallCard): string | null {
    return (
      card.image_uris?.art_crop ??
      card.card_faces?.[0]?.image_uris?.art_crop ??
      null
    );
  }
}
