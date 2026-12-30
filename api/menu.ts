import { getMenuCounts, getMerchantConfig, listAddons, listMenu } from './_lib/db.js';
import { getQueryParam, handleApiError, type ApiRequest, type ApiResponse } from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'Method tidak diizinkan.' }));
    return;
  }
  try {
    const category = getQueryParam(req, 'category');
    const q = getQueryParam(req, 'q');
    const [items, addons, counts] = await Promise.all([
      listMenu(category, q),
      listAddons(),
      getMenuCounts(),
    ]);
    // Edge cache menu payload on Vercel CDN to cut free-tier DB & function invocations
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.end(JSON.stringify({ items, addons, counts, merchant: getMerchantConfig() }));
  } catch (err) {
    handleApiError(res, err);
  }
}
