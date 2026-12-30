import {
  buildSessionCookie,
  createAdminSession,
  isProductionRequest,
  verifyAdminPin,
} from '../_lib/auth.js';
import { handleApiError, readJsonBody, sendJson, type ApiRequest, type ApiResponse } from '../_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const body = await readJsonBody(req);
    const pin = String(body.pin ?? '');
    if (!verifyAdminPin(pin)) {
      sendJson(res, 401, { error: 'Password admin tidak sesuai.' });
      return;
    }
    const token = await createAdminSession();
    res.setHeader('Set-Cookie', buildSessionCookie(token, isProductionRequest(req)));
    sendJson(res, 200, { ok: true });
  } catch (err) {
    handleApiError(res, err);
  }
}
