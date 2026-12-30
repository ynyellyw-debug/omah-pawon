import { getValidAdminSession } from '../_lib/auth.ts';
import { handleApiError, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const session = await getValidAdminSession(req);
    if (!session) {
      sendJson(res, 401, { authenticated: false });
      return;
    }
    sendJson(res, 200, { authenticated: true });
  } catch (err) {
    handleApiError(res, err);
  }
}
