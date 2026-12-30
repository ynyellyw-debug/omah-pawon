import { getValidAdminSession } from '../../_lib/auth.ts';
import { getAdminCounts, getTodaySummary, listAdminOrders } from '../../_lib/db.ts';
import { getQueryParam, handleApiError, sendJson, type ApiRequest, type ApiResponse } from '../../_lib/http.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const session = await getValidAdminSession(req);
    if (!session) {
      sendJson(res, 401, { error: 'Silakan login admin terlebih dahulu.' });
      return;
    }
    const status = getQueryParam(req, 'status');
    const [orders, summary, counts] = await Promise.all([
      listAdminOrders(status),
      getTodaySummary(),
      getAdminCounts(),
    ]);
    sendJson(res, 200, { orders, summary, counts });
  } catch (err) {
    handleApiError(res, err);
  }
}
