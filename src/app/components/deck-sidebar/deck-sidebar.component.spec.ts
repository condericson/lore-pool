import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeckSidebarComponent } from './deck-sidebar.component';
import { DeckStateService } from '../../services/deck-state.service';
import { ManapoolService } from '../../services/manapool.service';
import { of, throwError } from 'rxjs';
import { signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

describe('DeckSidebarComponent', () => {
  let component: DeckSidebarComponent;
  let fixture: ComponentFixture<DeckSidebarComponent>;
  let deckStateMock: any;
  let manapoolMock: jasmine.SpyObj<ManapoolService>;

  beforeEach(async () => {
    deckStateMock = {
      commander: signal(null),
      loreDeck: signal([]),
      totalCents: signal(0),
      deckSize: signal(0),
      clearAll: jasmine.createSpy('clearAll'),
      setCommander: jasmine.createSpy('setCommander'),
      removeCard: jasmine.createSpy('removeCard')
    };

    manapoolMock = jasmine.createSpyObj('ManapoolService', ['createPendingOrder']);

    await TestBed.configureTestingModule({
      imports: [DeckSidebarComponent, CurrencyPipe],
      providers: [
        { provide: DeckStateService, useValue: deckStateMock },
        { provide: ManapoolService, useValue: manapoolMock }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(DeckSidebarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should show alert on successful purchase', () => {
    // Setup state
    const mockCard = { card: { id: 'c1', name: 'Card 1' }, manapoolInventoryId: 'inv1' } as any;
    deckStateMock.loreDeck.set([mockCard]);
    deckStateMock.deckSize.set(1);

    manapoolMock.createPendingOrder.and.returnValue(of({ id: 'order-123', status: 'pending' }));
    spyOn(window, 'alert');

    component.onPurchaseClick();

    expect(manapoolMock.createPendingOrder).toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalledWith(jasmine.stringMatching(/Order ID: order-123/));
    expect(component.isPurchasing()).toBeFalse();
  });

  it('should handle purchase error', () => {
    const mockCard = { card: { id: 'c1', name: 'Card 1' }, manapoolInventoryId: 'inv1' } as any;
    deckStateMock.loreDeck.set([mockCard]);
    deckStateMock.deckSize.set(1);

    manapoolMock.createPendingOrder.and.returnValue(throwError(() => new Error('API Error')));
    spyOn(window, 'alert');

    component.onPurchaseClick();

    expect(window.alert).toHaveBeenCalledWith(jasmine.stringMatching(/Failed to create order/));
    expect(component.isPurchasing()).toBeFalse();
  });

  it('should alert if no cards have inventory IDs', () => {
    const mockCard = { card: { id: 'c1', name: 'Card 1' } } as any; // No inventory ID
    deckStateMock.loreDeck.set([mockCard]);
    deckStateMock.deckSize.set(1);

    spyOn(window, 'alert');

    component.onPurchaseClick();

    expect(manapoolMock.createPendingOrder).not.toHaveBeenCalled();
    expect(window.alert).toHaveBeenCalledWith(jasmine.stringMatching(/None of the cards in your deck/));
  });
});
