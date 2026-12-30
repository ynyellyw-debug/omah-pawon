import { createOrder } from '../_lib/db.ts';
import type { QuoteLineInput } from '../_lib/domain.ts';
import { handleApiError, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const created = await createOrder({
      service_type: String(body.service_type ?? ''),
      table_number: body.table_number as number | string | null | undefined,
      customer_name: body.customer_name as string | null | undefined,
      customer_wa: body.customer_wa as string | null | undefined,
      location_note: body.location_note as string | null | undefined,
      payment_method: body.payment_method as string | null | undefined,
      promo_code: body.promo_code == null ? null : String(body.promo_code),
      items: (Array.isArray(body.items) ? body.items : []) as QuoteLineInput[],
    });
    sendJson(res, 201, created);
  } catch (err) {
    handleApiError(res, err);
  }
}
