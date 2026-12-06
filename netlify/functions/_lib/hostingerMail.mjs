import nodemailer from 'nodemailer';
import MailComposer from 'nodemailer/lib/mail-composer/index.js';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { verifyEmailDeliverability } from './emailVerifier.mjs';

export function resolveSmtpConfig(input = {}) {
  const host = String(input.host || process.env.HOSTINGER_SMTP_HOST || 'smtp.hostinger.com').trim();
  const port = Number(input.port || process.env.HOSTINGER_SMTP_PORT || 465);
  const encryption = input.encryption || (port === 587 ? 'STARTTLS' : 'SSL/TLS');
  const secure = port === 465 || encryption === 'SSL/TLS';

  const imapHost = String(
    input.imapHost ||
      process.env.HOSTINGER_IMAP_HOST ||
      (host.startsWith('smtp.') ? host.replace(/^smtp\./, 'imap.') : 'imap.hostinger.com')
  ).trim();
  const imapPort = Number(input.imapPort || process.env.HOSTINGER_IMAP_PORT || 993);

  const senderEmail = String(
    input.senderEmail || process.env.HOSTINGER_EMAIL || 'hello@devacia.com'
  )
    .trim()
    .toLowerCase();
  const senderName = String(
    input.senderName || process.env.HOSTINGER_SENDER_NAME || 'Devacia'
  ).trim();
  const smtpPassword = String(
    input.smtpPassword || process.env.HOSTINGER_SMTP_PASSWORD || 'd[KO]bRw5!O'
  );

  const rawBoxes = Array.isArray(input.mailboxes) && input.mailboxes.length > 0
    ? input.mailboxes
    : [senderEmail];
  const mailboxes = Array.from(
    new Set(
      rawBoxes
        .map((m) => String(m || '').trim().toLowerCase())
        .filter((m) => m.includes('@'))
    )
  );
  if (!mailboxes.includes(senderEmail) && senderEmail.includes('@')) {
    mailboxes.unshift(senderEmail);
  }

  return {
    host,
    port,
    encryption,
    secure,
    imapHost,
    imapPort,
    senderName,
    senderEmail,
    smtpPassword,
    mailboxes,
  };
}

function createSmtpTransporter(cfg, authUser) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: authUser || cfg.senderEmail,
      pass: cfg.smtpPassword,
    },
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 15000,
  });
}

function createImapClient(cfg, authUser) {
  return new ImapFlow({
    host: cfg.imapHost,
    port: cfg.imapPort,
    secure: true,
    auth: {
      user: authUser || cfg.senderEmail,
      pass: cfg.smtpPassword,
    },
    logger: false,
    connectionTimeout: 12000,
    greetingTimeout: 12000,
    socketTimeout: 20000,
  });
}

function stripQuotedReply(text = '') {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const cleanLines = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (
      /^On .+ wrote:$/i.test(trimmed) ||
      /^-{2,}\s*Original Message\s*-{2,}$/i.test(trimmed) ||
      /^From:\s.+@/i.test(trimmed) ||
      trimmed.startsWith('>')
    ) {
      break;
    }
    cleanLines.push(line);
  }
  const joined = cleanLines.join('\n').trim();
  return joined || String(text || '').trim();
}

function htmlToPlainText(html = '') {
  return String(html || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanInvisibleChars(text = '') {
  return String(text || '')
    .replace(/[\u034f\u200b-\u200f\u2060\ufeff]/g, '')
    .replace(/\u00a0/g, ' ')
    .trim();
}

function classifyIntent(subject = '', body = '', isReply = false) {
  const head = `${subject}\n${body.slice(0, 400)}`.toLowerCase();
  if (
    /\b(not interested|no thanks|stop emailing|remove me|do not contact|opt out)\b/.test(head)
  ) {
    return { intent: 'not_interested', intent_label: 'Not Interested / Opt-out' };
  }
  const combined = `${subject}\n${body}`.toLowerCase();
  if (
    /\b(price|pricing|quote|quotation|cost|budget|estimate|proposal|rate|fees|retainer|deposit|invoice)\b/.test(
      combined
    )
  ) {
    return { intent: 'pricing_requested', intent_label: 'Pricing & Scope Requested' };
  }
  if (
    /\b(call|meeting|schedule|calendar|zoom|google meet|teams|slot|15-min|15 min|chat this week|next step)\b/.test(
      combined
    )
  ) {
    return { intent: 'meeting_requested', intent_label: 'Call / Meeting Requested' };
  }
  if (isReply) {
    return { intent: 'interested', intent_label: 'Live Thread Reply' };
  }
  return { intent: 'more_info', intent_label: 'Inbound Message' };
}

function inferCompanyName(emailAddress = '', subject = '') {
  const domain = String(emailAddress.split('@')[1] || '').toLowerCase();
  const freeProviders = new Set([
    'gmail.com',
    'outlook.com',
    'hotmail.com',
    'live.com',
    'yahoo.com',
    'icloud.com',
    'me.com',
    'proton.me',
    'protonmail.com',
    'aol.com',
  ]);

  if (!domain || freeProviders.has(domain)) {
    // Check if subject includes "Company | ..."
    const cleanSub = subject.replace(/^re:\s*/i, '').trim();
    if (cleanSub.includes('|')) {
      return cleanSub.split('|')[0].trim();
    }
    return domain ? `Direct (${domain})` : 'Inbound Prospect';
  }

  const root = domain.split('.')[0] || domain;
  return root
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeSubject(subject = '') {
  return String(subject || '')
    .replace(/^(re|fwd|fw):\s*/gi, '')
    .trim()
    .toLowerCase();
}

export async function verifyHostingerConnection(input = {}) {
  const cfg = resolveSmtpConfig(input);
  const started = Date.now();

  const smtpResult = {
    ok: false,
    host: cfg.host,
    port: cfg.port,
    encryption: cfg.encryption,
    user: cfg.senderEmail,
    error: null,
  };

  const imapResult = {
    ok: false,
    host: cfg.imapHost,
    port: cfg.imapPort,
    user: cfg.senderEmail,
    totalMessages: 0,
    unseenMessages: 0,
    folders: [],
    error: null,
  };

  try {
    const transporter = createSmtpTransporter(cfg, cfg.senderEmail);
    await transporter.verify();
    smtpResult.ok = true;
  } catch (err) {
    smtpResult.error = err?.response || err?.message || 'SMTP handshake failed';
  }

  const client = createImapClient(cfg, cfg.senderEmail);
  try {
    await client.connect();
    const boxes = await client.list();
    imapResult.folders = boxes.map((b) => b.path);
    const status = await client.status('INBOX', { messages: true, unseen: true });
    imapResult.ok = true;
    imapResult.totalMessages = status.messages || 0;
    imapResult.unseenMessages = status.unseen || 0;
    await client.logout();
  } catch (err) {
    imapResult.error = err?.responseText || err?.message || 'IMAP handshake failed';
    try {
      await client.close();
    } catch {}
  }

  return {
    success: smtpResult.ok && imapResult.ok,
    latencyMs: Date.now() - started,
    smtp: smtpResult,
    imap: imapResult,
  };
}

export async function sendHostingerEmail(payload = {}) {
  const cfg = resolveSmtpConfig(payload.smtp || payload);
  const recipient = String(payload.recipient || '').trim();
  if (!recipient || !recipient.includes('@')) {
    return { success: false, error: 'Valid recipient email is required.' };
  }

  const verification = await verifyEmailDeliverability(recipient);
  if (!verification.valid) {
    return {
      success: false,
      error: `Blocked send to undeliverable email "${recipient}" (${verification.reason}).`,
      verification,
    };
  }

  const requestedFrom = String(payload.senderEmail || cfg.senderEmail)
    .trim()
    .toLowerCase();
  const subject = String(payload.subject || 'Devacia Inquiry').trim();
  const textBody = String(payload.body || '').trim();
  const domain = cfg.senderEmail.split('@')[1] || 'devacia.com';
  const messageId = `<${Date.now()}.${Math.random().toString(36).slice(2, 10)}@${domain}>`;

  const trySendWithUser = async (fromAddress) => {
    const transporter = createSmtpTransporter(cfg, fromAddress);
    const mailOptions = {
      from: `"${cfg.senderName}" <${fromAddress}>`,
      to: recipient,
      subject,
      text: textBody,
      messageId,
      ...(payload.inReplyTo ? { inReplyTo: payload.inReplyTo } : {}),
      ...(payload.references ? { references: payload.references } : {}),
    };

    const rawBuffer = await new MailComposer(mailOptions).compile().build();
    const info = await transporter.sendMail({
      envelope: { from: fromAddress, to: recipient },
      raw: rawBuffer,
    });

    // Append sent copy to INBOX.Sent via IMAP
    let savedToSent = false;
    const imap = createImapClient(cfg, fromAddress);
    try {
      await imap.connect();
      const boxes = await imap.list();
      const sentBox =
        boxes.find((b) => b.path === 'INBOX.Sent' || b.specialUse === '\\Sent')?.path ||
        'INBOX.Sent';
      await imap.append(sentBox, rawBuffer, ['\\Seen']);
      savedToSent = true;
      await imap.logout();
    } catch {
      try {
        await imap.close();
      } catch {}
    }

    return {
      success: true,
      from: fromAddress,
      to: recipient,
      messageId: info?.messageId || messageId,
      savedToSent,
      message: `Email sent via ${cfg.host} (${fromAddress}) to ${recipient}${
        savedToSent ? ' and saved to INBOX.Sent' : ''
      }.`,
    };
  };

  try {
    return await trySendWithUser(requestedFrom);
  } catch (primaryErr) {
    // Fallback to primary configured senderEmail if a secondary rotation mailbox fails auth
    if (requestedFrom !== cfg.senderEmail) {
      try {
        return await trySendWithUser(cfg.senderEmail);
      } catch (fallbackErr) {
        return {
          success: false,
          error: fallbackErr?.response || fallbackErr?.message || 'Hostinger SMTP dispatch failed.',
        };
      }
    }
    return {
      success: false,
      error: primaryErr?.response || primaryErr?.message || 'Hostinger SMTP dispatch failed.',
    };
  }
}

export async function fetchHostingerInbox(input = {}, options = {}) {
  const cfg = resolveSmtpConfig(input.smtp || input);
  const limit = Math.min(Math.max(Number(options.limit || input.limit || 25), 5), 50);
  const includeAutomated = Boolean(options.includeAutomated || input.includeAutomated);

  const allMessages = [];
  const mailboxStatuses = [];

  for (const mailbox of cfg.mailboxes) {
    const client = createImapClient(cfg, mailbox);
    try {
      await client.connect();

      // 1. Inspect recent INBOX.Sent items to accurately detect replied_back threads
      const sentReceipts = [];
      try {
        const boxes = await client.list();
        const sentPath = boxes.find(
          (b) => b.path === 'INBOX.Sent' || b.specialUse === '\\Sent'
        )?.path;
        if (sentPath) {
          const sentLock = await client.getMailboxLock(sentPath);
          try {
            const sentStatus = await client.status(sentPath, { messages: true });
            const totalSent = sentStatus.messages || 0;
            if (totalSent > 0) {
              const sentStart = Math.max(1, totalSent - 39);
              for await (const sMsg of client.fetch(`${sentStart}:${totalSent}`, {
                envelope: true,
              })) {
                const env = sMsg.envelope;
                if (!env) continue;
                const toAddrs = (env.to || [])
                  .map((a) => String(a.address || '').toLowerCase())
                  .filter(Boolean);
                sentReceipts.push({
                  to: toAddrs,
                  inReplyTo: env.inReplyTo || '',
                  subjectNorm: normalizeSubject(env.subject || ''),
                  dateMs: env.date ? new Date(env.date).getTime() : 0,
                  dateIso: env.date ? new Date(env.date).toISOString() : '',
                });
              }
            }
          } finally {
            sentLock.release();
          }
        }
      } catch {
        // Non-fatal if Sent folder check fails
      }

      // 2. Fetch recent INBOX messages
      const lock = await client.getMailboxLock('INBOX');
      let totalInInbox = 0;
      let unseenCount = 0;
      try {
        const status = await client.status('INBOX', { messages: true, unseen: true });
        totalInInbox = status.messages || 0;
        unseenCount = status.unseen || 0;

        if (totalInInbox > 0) {
          const start = Math.max(1, totalInInbox - (limit - 1));
          for await (const msg of client.fetch(`${start}:${totalInInbox}`, {
            uid: true,
            flags: true,
            source: true,
          })) {
            const parsed = await simpleParser(msg.source);
            const fromAddr = parsed.from?.value?.[0]?.address?.toLowerCase() || '';
            const fromNameRaw = parsed.from?.value?.[0]?.name || '';
            const leadName =
              fromNameRaw.trim() ||
              (fromAddr.split('@')[0] || 'Unknown Sender')
                .replace(/[._-]/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase());

            const subject = String(parsed.subject || '(No Subject)').trim();
            const isAutomated =
              /^(no-?reply|noreply|mailer-daemon|postmaster|donotreply|notifications?)@/i.test(
                fromAddr
              ) || /temporary chatgpt login code/i.test(subject);

            if (isAutomated && !includeAutomated) {
              continue;
            }

            const rawText = cleanInvisibleChars(parsed.text || htmlToPlainText(parsed.html || ''));
            const cleanReplyText = stripQuotedReply(rawText);
            const snippetSource = cleanReplyText.replace(/\s+/g, ' ').trim();
            const snippet =
              snippetSource.length > 180
                ? `${snippetSource.slice(0, 177)}...`
                : snippetSource || subject;

            const isReply = Boolean(
              parsed.inReplyTo ||
                (Array.isArray(parsed.references) && parsed.references.length > 0) ||
                /^re:/i.test(subject)
            );

            const { intent, intent_label } = classifyIntent(subject, cleanReplyText, isReply);
            const dateObj = parsed.date ? new Date(parsed.date) : new Date();
            const dateMs = dateObj.getTime();
            const msgId = parsed.messageId || '';
            const subjNorm = normalizeSubject(subject);

            // Did we reply AFTER receiving this message?
            const matchedSent = sentReceipts.find(
              (s) =>
                s.dateMs > dateMs &&
                ((msgId && s.inReplyTo === msgId) ||
                  (fromAddr && s.to.includes(fromAddr) && s.subjectNorm === subjNorm))
            );

            const toHeader =
              parsed.to?.value?.[0]?.address?.toLowerCase() || mailbox;

            allMessages.push({
              id: `imap-${mailbox}-${msg.uid}`,
              uid: msg.uid,
              mailbox,
              lead_id: 0,
              lead_name: leadName,
              company_name: inferCompanyName(fromAddr, subject),
              sender_email: fromAddr || 'unknown@sender',
              recipient_mailbox: toHeader || mailbox,
              subject,
              snippet,
              full_body: rawText || snippet,
              received_at: dateObj.toISOString(),
              received_ms: dateMs,
              message_id: msgId || undefined,
              in_reply_to: parsed.inReplyTo || undefined,
              is_reply: isReply,
              is_automated: isAutomated,
              intent,
              intent_label,
              read: msg.flags?.has('\\Seen') ?? true,
              replied_back: Boolean(matchedSent),
              replied_at: matchedSent?.dateIso || undefined,
              source: 'imap',
            });
          }
        }
      } finally {
        lock.release();
      }

      mailboxStatuses.push({
        mailbox,
        ok: true,
        total: totalInInbox,
        unseen: unseenCount,
      });

      await client.logout();
    } catch (err) {
      mailboxStatuses.push({
        mailbox,
        ok: false,
        error: err?.responseText || err?.message || 'IMAP connection failed',
      });
      try {
        await client.close();
      } catch {}
    }
  }

  // Sort newest first
  allMessages.sort((a, b) => (b.received_ms || 0) - (a.received_ms || 0));

  const anySuccess = mailboxStatuses.some((s) => s.ok);
  return {
    success: anySuccess,
    replies: allMessages,
    mailboxStatuses,
    syncedAt: new Date().toISOString(),
    error: anySuccess
      ? null
      : mailboxStatuses.map((s) => `${s.mailbox}: ${s.error}`).join('; '),
  };
}

export async function markHostingerMessageSeen(input = {}) {
  const cfg = resolveSmtpConfig(input.smtp || input);
  const mailbox = String(input.mailbox || cfg.senderEmail).trim().toLowerCase();
  const uid = Number(input.uid);
  if (!uid) {
    return { success: false, error: 'Missing IMAP UID' };
  }

  const client = createImapClient(cfg, mailbox);
  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');
    try {
      await client.messageFlagsAdd({ uid }, ['\\Seen'], { uid: true });
    } finally {
      lock.release();
    }
    await client.logout();
    return { success: true };
  } catch (err) {
    try {
      await client.close();
    } catch {}
    return { success: false, error: err?.responseText || err?.message || 'Failed to mark read' };
  }
}
