import { getMerchantConfig, getOrderByCode } from '../_lib/db.ts';
import { getQueryParam, handleApiError, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const code = getQueryParam(req, 'code');
    const result = await getOrderByCode(code);
    if (!result) {
      sendJson(res, 404, { error: 'Pesanan tidak ditemukan.' });
      return;
    }
    sendJson(res, 200, { ...result, merchant: getMerchantConfig() });
  } catch (err) {
    handleApiError(res, err);
  }
}
