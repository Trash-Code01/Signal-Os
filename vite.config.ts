import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import { spawn } from 'child_process';

function hostingerMailPlugin(): Plugin {
  return {
    name: 'hostinger-mail-api',
    configureServer(server) {
      // 1. Send Email Endpoint
      server.middlewares.use('/api/send-email', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const data = JSON.parse(body || '{}');
            const { recipient, subject, body: emailBody, senderEmail, senderPassword } = data;

            if (!recipient) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Missing recipient email' }));
              return;
            }

            const scriptPath = path.resolve(__dirname, 'services/hostinger_mailer.py');
            const args = [
              scriptPath,
              'send',
              recipient,
              subject || 'Devacia Inquiry',
              emailBody || 'Hi,\n\nFollowing up regarding your website.\n\nBest regards,\nLaraib Asjad',
              senderEmail || 'hello@devacia.com',
              senderPassword || 'd[KO]bRw5!O',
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
              res.setHeader('Content-Type', 'application/json');
              if (code === 0) {
                res.end(
                  JSON.stringify({
                    success: true,
                    message: `Email dispatched to ${recipient} via Hostinger SMTP and saved to INBOX.Sent folder!`,
                    stdout: stdout.trim(),
                  })
                );
              } else {
                res.statusCode = 500;
                res.end(
                  JSON.stringify({
                    success: false,
                    error: stderr || stdout || 'Failed to dispatch email',
                  })
                );
              }
            });
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        });
      });

      // 2. Check Inbound Replies Endpoint
      server.middlewares.use('/api/check-replies', (_req, res) => {
        const scriptPath = path.resolve(__dirname, 'services/hostinger_mailer.py');
        const args = [scriptPath, 'check', 'hello@devacia.com', 'd[KO]bRw5!O'];

        const py = spawn('python', args);
        let stdout = '';
        py.stdout.on('data', (d) => {
          stdout += d.toString();
        });

        py.on('close', (code) => {
          res.setHeader('Content-Type', 'application/json');
          if (code === 0) {
            try {
              const jsonStart = stdout.indexOf('[');
              const jsonEnd = stdout.lastIndexOf(']') + 1;
              if (jsonStart !== -1 && jsonEnd !== -1) {
                const replies = JSON.parse(stdout.substring(jsonStart, jsonEnd));
                res.end(JSON.stringify({ success: true, replies }));
                return;
              }
            } catch {}
            res.end(JSON.stringify({ success: true, raw: stdout }));
          } else {
            res.statusCode = 500;
            res.end(JSON.stringify({ success: false, error: stdout }));
          }
        });
      });

      // 3. Send WhatsApp via pywhatkit Runner Endpoint
      server.middlewares.use('/api/send-whatsapp', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });
        req.on('end', () => {
          try {
            const data = JSON.parse(body || '{}');
            const { phone, message } = data;

            if (!phone) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: 'Missing phone number' }));
              return;
            }

            const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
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
              res.setHeader('Content-Type', 'application/json');
              const targetUrl = `https://web.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(message || '')}`;
              if (code === 0) {
                res.end(
                  JSON.stringify({
                    success: true,
                    message: `WhatsApp message dispatched to ${cleanPhone} via pywhatkit runner!`,
                    targetUrl,
                    stdout: stdout.trim(),
                  })
                );
              } else {
                res.statusCode = 500;
                res.end(
                  JSON.stringify({
                    success: false,
                    error: stderr || stdout || 'Failed to dispatch WhatsApp message',
                    targetUrl,
                  })
                );
              }
            });
          } catch (err: any) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err.message }));
          }
        });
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
