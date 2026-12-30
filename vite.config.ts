import { defineConfig, loadEnv, type Plugin } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import menuHandler from './api/menu.ts';
import quoteHandler from './api/quote.ts';
import ordersIndexHandler from './api/orders/index.ts';
import orderDetailHandler from './api/orders/[code].ts';
import adminLoginHandler from './api/admin/login.ts';
import adminLogoutHandler from './api/admin/logout.ts';
import adminMeHandler from './api/admin/me.ts';
import adminOrdersHandler from './api/admin/orders/index.ts';
import adminActionHandler from './api/admin/orders/[code]/action.ts';
import type { ApiRequest, ApiResponse } from './api/_lib/http.ts';

function localApiPlugin(): Plugin {
  return {
    name: 'omah-pawon-local-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? '';
        if (!rawUrl.startsWith('/api/')) {
          next();
          return;
        }

        const parsed = new URL(rawUrl, 'http://localhost');
        const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
        const apiReq = req as ApiRequest;
        const apiRes = res as ApiResponse;
        apiReq.query = Object.fromEntries(parsed.searchParams.entries());

        if (pathname === '/api/menu') {
          await menuHandler(apiReq, apiRes);
          return;
        }
        if (pathname === '/api/quote') {
          await quoteHandler(apiReq, apiRes);
          return;
        }
        if (pathname === '/api/orders') {
          await ordersIndexHandler(apiReq, apiRes);
          return;
        }
        const orderMatch = pathname.match(/^\/api\/orders\/([^/]+)$/);
        if (orderMatch) {
          apiReq.query.code = decodeURIComponent(orderMatch[1]);
          await orderDetailHandler(apiReq, apiRes);
          return;
        }
        if (pathname === '/api/admin/login') {
          await adminLoginHandler(apiReq, apiRes);
          return;
        }
        if (pathname === '/api/admin/logout') {
          await adminLogoutHandler(apiReq, apiRes);
          return;
        }
        if (pathname === '/api/admin/me') {
          await adminMeHandler(apiReq, apiRes);
          return;
        }
        if (pathname === '/api/admin/orders') {
          await adminOrdersHandler(apiReq, apiRes);
          return;
        }
        const actionMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)\/action$/);
        if (actionMatch) {
          apiReq.query.code = decodeURIComponent(actionMatch[1]);
          await adminActionHandler(apiReq, apiRes);
          return;
        }

        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Endpoint tidak ditemukan.' }));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  for (const [k, v] of Object.entries(env)) {
    if (process.env[k] === undefined && v !== '') {
      process.env[k] = v;
    }
  }
  return {
    plugins: [tailwindcss(), svelte(), localApiPlugin()],
  };
});
