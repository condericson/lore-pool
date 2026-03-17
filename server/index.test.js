import request from 'supertest';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import app from './index.js';

const mock = new MockAdapter(axios);

describe('LorePool Server API', () => {
  beforeEach(() => {
    mock.reset();
  });

  it('should return health status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('should proxy pricing requests correctly', async () => {
    const scryfallId = 'b6a857fb-159f-40c4-8988-da91d8521a60';
    mock.onGet('https://manapool.com/api/v1/products/singles').reply(200, {
      data: [{
        scryfall_id: scryfallId,
        name: 'Test Card',
        price_cents_nm_nonfoil: 150,
        url: 'https://manapool.com/p/123',
        variants: [
          { product_id: 'inv-123', condition_id: 'NM', finish_id: 'NON', low_price: 150 }
        ]
      }]
    });

    const res = await request(app)
      .get('/api/products/singles')
      .query({ scryfall_ids: scryfallId, quality: 'NM', finish: 'NON' });

    expect(res.statusCode).toBe(200);
    expect(res.body.prices[scryfallId]).toBe(150);
    expect(res.body.prices[`${scryfallId}_inventory_id`]).toBe('inv-123');
    expect(res.body.prices[`${scryfallId}_url`]).toBe('https://manapool.com/p/123');
  });

  it('should handle pending order creation', async () => {
    mock.onPost('https://manapool.com/api/v1/buyer/orders/pending-orders').reply(200, {
      id: 'order-uuid',
      status: 'pending'
    });

    const res = await request(app)
      .post('/api/orders/pending')
      .send({ line_items: [{ inventory_id: 'inv-123', quantity_selected: 1 }] });

    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe('order-uuid');
    
    // Verify address was injected
    const lastRequest = mock.history.post[0];
    const body = JSON.parse(lastRequest.data);
    expect(body.shipping_address.city).toBe('Woodstock');
  });

  it('should return 400 for invalid UUIDs', async () => {
    const res = await request(app)
      .get('/api/products/singles')
      .query({ scryfall_ids: 'not-a-uuid' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toContain('valid scryfall_id is required');
  });
});
