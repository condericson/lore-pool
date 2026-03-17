import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeckViewComponent } from './deck-view.component';
import { DeckStateService } from '../../services/deck-state.service';
import { signal, computed } from '@angular/core';
import { LoreCard } from '../../models/lore-card.model';

const mockLoreCard: LoreCard = {
  card: {
    id: 'xyz-456',
    name: 'Cathar Commando',
    type_line: 'Creature — Human Soldier',
    set: 'mid',
    set_name: 'Innistrad: Midnight Hunt',
    rarity: 'common',
    cmc: 2,
    image_uris: { art_crop: 'https://example.com/art2.jpg' } as any,
  },
  loreConnections: ['Name'],
  manapoolPriceCents: 25,
  addedAt: Date.now(),
};

describe('DeckViewComponent', () => {
  let component: DeckViewComponent;
  let fixture: ComponentFixture<DeckViewComponent>;
  let deckMock: jasmine.SpyObj<DeckStateService>;

  beforeEach(async () => {
    deckMock = jasmine.createSpyObj('DeckStateService', ['addCard', 'removeCard', 'isInDeck'], {
      loreResults: signal<LoreCard[]>([mockLoreCard]),
      loreDeck: signal<LoreCard[]>([]),
      commanderName: signal(''),
      isSearching: signal(false),
      isPricingLoading: signal(false),
      totalCents: computed(() => 0),
      deckSize: computed(() => 0),
      pricedCardCount: computed(() => 1),
    });
    deckMock.isInDeck.and.returnValue(false);

    await TestBed.configureTestingModule({
      imports: [DeckViewComponent],
      providers: [{ provide: DeckStateService, useValue: deckMock }],
    }).compileComponents();

    fixture = TestBed.createComponent(DeckViewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call addCard when add() is invoked', () => {
    component.add(mockLoreCard);
    expect(deckMock.addCard).toHaveBeenCalledWith(mockLoreCard);
  });

  it('should call removeCard when remove() is invoked', () => {
    component.remove('xyz-456');
    expect(deckMock.removeCard).toHaveBeenCalledWith('xyz-456');
  });

  it('should format price correctly', () => {
    expect(component.formatPrice(199)).toBe('$1.99');
    expect(component.formatPrice(50)).toBe('$0.50');
    expect(component.formatPrice(0)).toBe('$0.00');
  });

  it('should return correct badge class for each connection type', () => {
    expect(component.badgeClass('Name')).toBe('badge-name');
    expect(component.badgeClass('Appears in Art')).toBe('badge-art');
    expect(component.badgeClass('Flavor Text')).toBe('badge-flavor');
    expect(component.badgeClass('Story Spotlight')).toBe('badge-spotlight');
  });

  it('should return correct badge icon for each connection type', () => {
    expect(component.badgeIcon('Name')).toBe('📖');
    expect(component.badgeIcon('Story Spotlight')).toBe('⭐');
  });

  it('should resolve art_crop from image_uris', () => {
    const art = component.getArt(mockLoreCard);
    expect(art).toBe('https://example.com/art2.jpg');
  });

  it('should return null art for card with no images', () => {
    const noArt: LoreCard = { ...mockLoreCard, card: { ...mockLoreCard.card, image_uris: undefined } };
    expect(component.getArt(noArt)).toBeNull();
  });
});
