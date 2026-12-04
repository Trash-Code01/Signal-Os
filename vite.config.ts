import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { spawn } from 'child_process';
import type { IncomingMessage, ServerResponse } from 'http';
import {
  verifyHostingerConnection,
  sendHostingerEmail,
  fetchHostingerInbox,
  markHostingerMessageSeen,
} from './netlify/functions/_lib/hostingerMail.mjs';
import {
  crawlWebsiteMainPages,
  discoverLiveBusinesses,
  findBusinessWebsite,
} from './netlify/functions/_lib/leadDiscovery.mjs';
import { captureWebsiteScreenshot } from './netlify/functions/_lib/screenshot.mjs';
import { generatePersonalizedEmailFromSite } from './netlify/functions/_lib/aiEmailGenerator.mjs';

function readJsonBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, data: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
}

function hostingerMailPlugin(): Plugin {
  return {
    name: 'hostinger-mail-api',
    configureServer(server) {
      // 1. Send Email Endpoint (Live Hostinger SMTP + IMAP INBOX.Sent append)
      server.middlewares.use('/api/send-email', async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { success: false, error: 'Method not allowed' });
          return;
        }
        try {
          const payload = await readJsonBody(req);
          const result = await sendHostingerEmail(payload);
          sendJson(res, result.success ? 200 : 400, result);
        } catch (err: any) {
          sendJson(res, 500, { success: false, error: err?.message || 'Send failed' });
        }
      });

      // 2. Check Inbound Replies Endpoint (Live Hostinger IMAP)
      server.middlewares.use('/api/check-replies', async (req, res) => {
        try {
          const payload = req.method === 'POST' ? await readJsonBody(req) : {};
          const result = await fetchHostingerInbox(payload, {
            limit: Number(payload?.limit || 25),
            includeAutomated: Boolean(payload?.includeAutomated),
          });
          sendJson(res, result.success ? 200 : 500, result);
        } catch (err: any) {
          sendJson(res, 500, { success: false, error: err?.message || 'IMAP sync failed' });
        }
      });

      // 3. Verify SMTP + IMAP Handshake Endpoint
      server.middlewares.use('/api/verify-mail', async (req, res) => {
        try {
          const payload = req.method === 'POST' ? await readJsonBody(req) : {};
          const result = await verifyHostingerConnection(payload?.smtp || payload);
          sendJson(res, result.success ? 200 : 500, result);
        } catch (err: any) {
          sendJson(res, 500, { success: false, error: err?.message || 'Verification failed' });
        }
      });

      // 4. Mark IMAP Reply as Read
      server.middlewares.use('/api/mark-reply-read', async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { success: false, error: 'Method not allowed' });
          return;
        }
        try {
          const payload = await readJsonBody(req);
          const result = await markHostingerMessageSeen(payload);
          sendJson(res, result.success ? 200 : 500, result);
        } catch (err: any) {
          sendJson(res, 500, { success: false, error: err?.message || 'Failed to mark read' });
        }
      });

      // 5. Discover Real Live Businesses (OSM Photon + Nominatim + Live Website Crawl)
      server.middlewares.use('/api/discover-leads', async (req, res) => {
        try {
          const payload = req.method === 'POST' ? await readJsonBody(req) : {};
          const result = await discoverLiveBusinesses(payload);
          sendJson(res, 200, result);
        } catch (err: any) {
          sendJson(res, 500, { success: false, leads: [], error: err?.message || 'Discovery failed' });
        }
      });

      // 6. Verify Single Website & Crawl Main Up-to-4 Pages
      server.middlewares.use('/api/verify-link', async (req, res) => {
        try {
          const payload = req.method === 'POST' ? await readJsonBody(req) : {};
          let targetUrl = payload?.url || '';
          if (!targetUrl && payload?.name) {
            targetUrl = (await findBusinessWebsite(payload.name, payload?.city || '')) || '';
          }
          if (!targetUrl) {
            sendJson(res, 200, { success: true, reachable: false, error: 'No website found online', captured_pages: [] });
            return;
          }
          const result = await crawlWebsiteMainPages(targetUrl, { timeoutMs: 3800, maxPages: 4 });
          sendJson(res, 200, { success: true, ...result });
        } catch (err: any) {
          sendJson(res, 500, { success: false, reachable: false, error: err?.message || 'Verification failed' });
        }
      });

      // 7. Capture Live Desktop/Mobile Screenshot (Server-side proxy with fullPage support)
      server.middlewares.use('/api/screenshot', async (req, res) => {
        try {
          const parsed = new URL(req.url || '/', 'http://localhost:3000');
          const targetUrl = parsed.searchParams.get('url') || '';
          const viewport = parsed.searchParams.get('viewport') === 'mobile' ? 'mobile' : 'desktop';
          const fullPage =
            parsed.searchParams.get('fullPage') === '1' || parsed.searchParams.get('fullPage') === 'true';
          if (!targetUrl) {
            sendJson(res, 400, { error: 'Missing url parameter' });
            return;
          }
          const result = await captureWebsiteScreenshot(targetUrl, viewport, { fullPage });
          if (!result.ok || !result.buffer) {
            res.setHeader('Cache-Control', 'no-store');
            sendJson(res, result.blockedByWaf ? 422 : 502, {
              error: result.error || 'Capture failed',
              blockedByWaf: Boolean(result.blockedByWaf),
            });
            return;
          }
          res.statusCode = 200;
          res.setHeader('Content-Type', result.contentType || 'image/jpeg');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.end(result.buffer);
        } catch (err: any) {
          sendJson(res, 500, { error: err?.message || 'Screenshot proxy error' });
        }
      });

      // 8. Multimodal AI Personalized Email Generation (Screenshot Vision + 4-page HTML Audit)
      server.middlewares.use('/api/generate-email', async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { success: false, error: 'Method not allowed' });
          return;
        }
        try {
          const payload = await readJsonBody(req);
          const result = await generatePersonalizedEmailFromSite(payload || {});
          sendJson(res, result.success ? 200 : 400, result);
        } catch (err: any) {
          sendJson(res, 500, { success: false, error: err?.message || 'AI email generation failed' });
        }
      });

      // 8. Send WhatsApp via pywhatkit Runner Endpoint
      server.middlewares.use('/api/send-whatsapp', async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method not allowed' });
          return;
        }

        try {
          const data = await readJsonBody(req);
          const { phone, message } = data || {};

          if (!phone) {
            sendJson(res, 400, { error: 'Missing phone number' });
            return;
          }

          const cleanPhone = String(phone).replace(/[\s\-\(\)]/g, '');
          const scriptPath = path.resolve(__dirname, 'services/whatsapp_runner.py');
          const args = [
            scriptPath,
            cleanPhone,
            message || 'Hi, this is Devacia Lead Intelligence reaching out.',
          ];

          const py = spawn('python', args);
          let stdout = '';
          let stderr = '';
          py.stdout.on('data', (d) => {
            stdout += d.toString();
          });
          py.stderr.on('data', (d) => {
            stderr += d.toString();
          });

          py.on('close', (code) => {
            const targetUrl = `https://web.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(message || '')}`;
            if (code === 0) {
              sendJson(res, 200, {
                success: true,
                message: `WhatsApp message dispatched to ${cleanPhone} via pywhatkit runner!`,
                targetUrl,
                stdout: stdout.trim(),
              });
            } else {
              sendJson(res, 500, {
                success: false,
                error: stderr || stdout || 'Failed to dispatch WhatsApp message',
                targetUrl,
              });
            }
          });
        } catch (err: any) {
          sendJson(res, 500, { error: err?.message || 'WhatsApp dispatch error' });
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), hostingerMailPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
});
