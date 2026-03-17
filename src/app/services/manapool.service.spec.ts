import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ManapoolService } from './manapool.service';

describe('ManapoolService', () => {
  let service: ManapoolService;
  let httpMock: HttpTestingController;
  const SERVER_BASE = 'http://localhost:3000';

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [ManapoolService]
    });
    service = TestBed.inject(ManapoolService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should fetch prices for cards using chunks', () => {
    const scryfallIds = ['id1', 'id2'];
    const mockResponse = {
      prices: {
        'id1': 100,
        'id2': 200,
        'id1_inventory_id': 'inv1'
      }
    };

    service.getPricesForCards(scryfallIds, 'NM', 'NON').subscribe(priceMap => {
      expect(priceMap.get('id1')).toBe(100 as any);
      expect(priceMap.get('id2')).toBe(200 as any);
      expect(priceMap.get('id1_inventory_id')).toBe('inv1' as any);
    });

    const req = httpMock.expectOne(req => 
      req.url.includes('/api/products/singles') && 
      req.params.get('quality') === 'NM' &&
      req.params.get('finish') === 'NON'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('should create a pending order', () => {
    const lineItems = [{ inventory_id: 'inv-1', quantity_selected: 1 }];
    const mockOrderRes = { id: 'order-123', status: 'pending' };

    service.createPendingOrder(lineItems).subscribe(res => {
      expect(res.id).toBe('order-123');
      expect(res.status).toBe('pending');
    });

    const req = httpMock.expectOne(`${SERVER_BASE}/api/orders/pending`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ line_items: lineItems });
    req.flush(mockOrderRes);
  });

  it('should return empty map if no IDs provided to getPricesForCards', () => {
    service.getPricesForCards([]).subscribe(map => {
      expect(map.size).toBe(0);
    });
    httpMock.expectNone(`${SERVER_BASE}/api/products/singles`);
  });
});
