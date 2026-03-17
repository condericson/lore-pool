import { TestBed } from '@angular/core/testing';
import { DeckStateService } from './deck-state.service';
import { ManapoolService } from './manapool.service';
import { of } from 'rxjs';
import { LoreCard } from '../models/lore-card.model';

describe('DeckStateService', () => {
  let service: DeckStateService;
  let manapoolMock: jasmine.SpyObj<ManapoolService>;

  const mockCard: LoreCard = {
    card: {
      id: 'card-1',
      name: 'Test Card',
      image_uris: { normal: 'url', art_crop: 'crop' },
      type_line: 'Creature',
      oracle_text: 'Text',
      mana_cost: '{1}',
      set: 'set',
      collector_number: '1'
    } as any,
    loreConnections: [],
    addedAt: Date.now()
  };

  beforeEach(() => {
    manapoolMock = jasmine.createSpyObj('ManapoolService', ['getPricesForCards']);
    
    TestBed.configureTestingModule({
      providers: [
        DeckStateService,
        { provide: ManapoolService, useValue: manapoolMock }
      ]
    });
    
    service = TestBed.inject(DeckStateService);
    // Clear localStorage for each test
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should initialize with empty state if storage is empty', () => {
    expect(service.loreDeck()).toEqual([]);
    expect(service.commander()).toBeNull();
  });

  it('should add a card to the deck', () => {
    service.addCard(mockCard);
    expect(service.loreDeck().length).toBe(1);
    expect(service.loreDeck()[0].card.id).toBe('card-1');
  });

  it('should not add duplicate cards to the deck', () => {
    service.addCard(mockCard);
    service.addCard(mockCard);
    expect(service.loreDeck().length).toBe(1);
  });

  it('should set the commander and remove from deck', () => {
    service.addCard(mockCard);
    service.setCommander(mockCard);
    
    expect(service.commander()?.card.id).toBe('card-1');
    expect(service.loreDeck().length).toBe(0);
  });

  it('should remove a card from everywhere', () => {
    service.addCard(mockCard);
    service.removeCard('card-1');
    expect(service.loreDeck().length).toBe(0);
    
    service.setCommander(mockCard);
    service.removeCard('card-1');
    expect(service.commander()).toBeNull();
  });

  it('should calculate total cents correctly', () => {
    const card1 = { ...mockCard, card: { ...mockCard.card, id: '1' } as any, manapoolPriceCents: 100 };
    const card2 = { ...mockCard, card: { ...mockCard.card, id: '2' } as any, manapoolPriceCents: 250 };
    
    service.addCard(card1);
    service.addCard(card2);
    
    expect(service.totalCents()).toBe(350);
  });

  it('should enrich cards with prices and inventory IDs', () => {
    service.addCard(mockCard);
    const prices = new Map<string, any>();
    prices.set('card-1', 500);
    prices.set('card-1_inventory_id', 'inv-123');
    
    service.enrichResultsWithPrices(prices);
    
    expect(service.loreDeck()[0].manapoolPriceCents).toBe(500);
    expect(service.loreDeck()[0].manapoolInventoryId).toBe('inv-123');
  });
});
