import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { provideHttpClient } from '@angular/common/http';
import { CharacterSearchComponent } from './character-search.component';
import { ScryfallService } from '../../services/scryfall.service';
import { of } from 'rxjs';

const mockCard = {
  id: 'abc-123',
  name: 'Thalia, Guardian of Thraben',
  type_line: 'Legendary Creature — Human Cleric',
  set: 'dka',
  set_name: 'Dark Ascension',
  rarity: 'rare',
  cmc: 2,
  image_uris: { art_crop: 'https://example.com/art.jpg' } as any,
};

describe('CharacterSearchComponent', () => {
  let component: CharacterSearchComponent;
  let fixture: ComponentFixture<CharacterSearchComponent>;
  let scryfallSpy: jasmine.SpyObj<ScryfallService>;

  beforeEach(async () => {
    scryfallSpy = jasmine.createSpyObj('ScryfallService', ['searchCharacters', 'loreSearch']);
    scryfallSpy.searchCharacters.and.returnValue(of([mockCard as any]));

    await TestBed.configureTestingModule({
      imports: [CharacterSearchComponent, BrowserAnimationsModule],
      providers: [
        provideHttpClient(),
        { provide: ScryfallService, useValue: scryfallSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CharacterSearchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit characterSelected when a card is selected', () => {
    let emitted: any = null;
    component.characterSelected.subscribe(c => (emitted = c));
    component.onSelect(mockCard as any);
    expect(emitted).toEqual(mockCard);
  });

  it('should set query to card name after selection', () => {
    component.onSelect(mockCard as any);
    expect(component.query).toBe('Thalia, Guardian of Thraben');
  });

  it('should clear results after selection', () => {
    component.results.set([mockCard as any]);
    component.onSelect(mockCard as any);
    expect(component.results()).toEqual([]);
  });

  it('should not trigger search for queries shorter than 2 characters', () => {
    component.onQueryChange('a');
    expect(scryfallSpy.searchCharacters).not.toHaveBeenCalled();
  });

  it('should return art_crop URL from image_uris', () => {
    const art = component.getArt(mockCard as any);
    expect(art).toBe('https://example.com/art.jpg');
  });

  it('should return null art for card without image_uris', () => {
    const cardNoArt = { ...mockCard, image_uris: undefined };
    expect(component.getArt(cardNoArt as any)).toBeNull();
  });
});
