import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import {
  ScryfallCard,
  ScryfallSearchResponse,
} from '../models/scryfall-card.model';
import { LoreCard, LoreConnection } from '../models/lore-card.model';

const SCRYFALL_BASE = 'https://api.scryfall.com';

@Injectable({ providedIn: 'root' })
export class ScryfallService {
  private http = inject(HttpClient);

  /** Search for Legendary Creatures or Planeswalkers matching the query string */
  searchCharacters(query: string): Observable<ScryfallCard[]> {
    if (!query.trim()) return of([]);
    const q = `(t:legendary t:creature OR t:planeswalker) name:/${query}/`;
    const params = new HttpParams()
      .set('q', q)
      .set('order', 'name')
      .set('unique', 'cards');
    return this.http
      .get<ScryfallSearchResponse>(`${SCRYFALL_BASE}/cards/search`, { params })
      .pipe(
        map(res => res.data),
        catchError(() => of([])),
      );
  }

  /**
   * Lore Search — finds all cards narratively connected to a character.
   * Runs four Scryfall queries in parallel and deduplicates, tagging each
   * card with its lore connection type(s).
   */
  loreSearch(character: ScryfallCard): Observable<LoreCard[]> {
    const name = character.name.split(' // ')[0]; // handle double-faced
    const set = character.set;

    const queries: Array<{ q: string; connection: LoreConnection }> = [
      {
        q: `name:/${name}/ -t:legendary -t:planeswalker`,
        connection: 'Name',
      },
      { q: `art:${name}`, connection: 'Appears in Art' },
      { q: `flavor:${name}`, connection: 'Flavor Text' },
      { q: `is:spotlight set:${set}`, connection: 'Story Spotlight' },
    ];

    const searches$ = queries.map(({ q, connection }) =>
      this.http
        .get<ScryfallSearchResponse>(`${SCRYFALL_BASE}/cards/search`, {
          params: new HttpParams().set('q', q).set('unique', 'cards'),
        })
        .pipe(
          map(res =>
            res.data.map(card => ({ card, connection })),
          ),
          catchError(() => of([])),
        ),
    );

    return forkJoin(searches$).pipe(
      map(results => {
        const flat = results.flat();
        
        // Include the character card itself as a result
        flat.push({ card: character, connection: 'Name' });

        // Deduplicate by card ID — merge lore connections
        const map = new Map<
          string,
          { card: ScryfallCard; connections: Set<LoreConnection> }
        >();
        for (const { card, connection } of flat) {
          if (!map.has(card.id)) {
            map.set(card.id, { card, connections: new Set() });
          }
          map.get(card.id)!.connections.add(connection);
        }
        return Array.from(map.values()).map(
          ({ card, connections }): LoreCard => ({
            card,
            loreConnections: Array.from(connections),
            addedAt: Date.now(),
          }),
        );
      }),
    );
  }
}
