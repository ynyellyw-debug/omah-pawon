import { createQuote } from './_lib/db.js';
import type { QuoteLineInput, ServiceType } from './_lib/domain.js';
import { handleApiError, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const items = (Array.isArray(body.items) ? body.items : []) as QuoteLineInput[];
    const serviceType = String(body.service_type ?? 'dine_in') as ServiceType;
    const promoCode = body.promo_code == null ? null : String(body.promo_code);
    const quote = await createQuote(items, serviceType, promoCode);
    sendJson(res, 200, quote);
  } catch (err) {
    handleApiError(res, err);
  }
}
