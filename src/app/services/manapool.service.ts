import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { BackendPriceResponse } from '../models/manapool-product.model';

const SERVER_BASE = 'http://localhost:3000';
const CHUNK_SIZE = 100;

@Injectable({ providedIn: 'root' })
export class ManapoolService {
  private http = inject(HttpClient);

  getPricesForCards(
    scryfallIds: string[],
    quality: string = 'ANY',
    finish: string = 'NON'
  ): Observable<Map<string, number>> {
    if (!scryfallIds.length) return of(new Map());

    const chunks = this.chunk(scryfallIds, CHUNK_SIZE);
    const requests$ = chunks.map(ids => {
      let params = new HttpParams()
        .set('quality', quality)
        .set('finish', finish);
      ids.forEach(id => (params = params.append('scryfall_ids', id)));
      return this.http
        .get<BackendPriceResponse>(`${SERVER_BASE}/api/products/singles`, { params })
        .pipe(catchError(() => of({ prices: {} })));
    });

    return forkJoin(requests$).pipe(
      map(responses => {
        const fullMap = new Map<string, any>();
        responses.forEach(res => {
          if (res.prices) {
            const prices = res.prices as any;
            Object.keys(prices).forEach(key => {
              fullMap.set(key, prices[key]);
            });
          }
        });
        return fullMap;
      })
    );
  }

  getBuyUrl(scryfallId: string): Observable<string | null> {
    const params = new HttpParams().append('scryfall_ids', scryfallId);
    return this.http
      .get<BackendPriceResponse>(`${SERVER_BASE}/api/products/singles`, { params })
      .pipe(
        map(res => {
          const url = res.prices ? res.prices[`${scryfallId}_url`] : null;
          return typeof url === 'string' ? url : null;
        }),
        catchError(() => of(null))
      );
  }

  /**
   * Creates a pending order on ManaPool via the server proxy
   * @param lineItems List of inventory IDs and quantities
   * @returns Observable with the pending order response { id, ... }
   */
  createPendingOrder(lineItems: { inventory_id: string; quantity_selected: number }[]): Observable<any> {
    return this.http.post(`${SERVER_BASE}/api/orders/pending`, { line_items: lineItems });
  }

  private chunk<T>(arr: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let i = 0; i < arr.length; i += size) {
      chunks.push(arr.slice(i, i + size));
    }
    return chunks;
  }
}
