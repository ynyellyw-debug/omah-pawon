import {
  buildClearSessionCookie,
  deleteAdminSession,
  isProductionRequest,
} from '../_lib/auth.js';
import { handleApiError, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    await deleteAdminSession(req);
    res.setHeader('Set-Cookie', buildClearSessionCookie(isProductionRequest(req)));
    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleApiError(res, err);
  }
}
