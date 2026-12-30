import { getValidAdminSession } from '../../../_lib/auth.ts';
import { applyAdminOrderAction } from '../../../_lib/db.ts';
import type { AdminAction } from '../../../_lib/domain.ts';
import {
  getQueryParam,
  handleApiError,
  readJsonBody,
  sendJson,
  type ApiRequest,
  type ApiResponse,
} from '../../../_lib/http.ts';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method tidak diizinkan.' });
    return;
  }
  try {
    const session = await getValidAdminSession(req);
    if (!session) {
      sendJson(res, 401, { error: 'Silakan login admin terlebih dahulu.' });
      return;
    }
    const code = getQueryParam(req, 'code');
    const body = await readJsonBody(req);
    const action = String(body.action ?? '') as AdminAction;
    const reason = body.reason == null ? null : String(body.reason);
    const updated = await applyAdminOrderAction(code, action, reason);
    sendJson(res, 200, updated);
  } catch (err) {
    handleApiError(res, err);
  }
}
