/**
 * SignalOS Multi-Channel Auto-Sender Content Script
 * Supports: web.whatsapp.com, instagram.com, and ig.me
 */

(function () {
  'use strict';

  const host = window.location.hostname;
  console.log(`[SignalOS] Auto-Sender active on ${host}.`);

  // Floating Status Pill UI
  function createPill(channelName, accentColor = '#10b981') {
    const pill = document.createElement('div');
    pill.id = 'signalos-auto-sender-pill';
    pill.style.cssText = `
      position: fixed;
      top: 16px;
      right: 24px;
      z-index: 999999;
      background: #0f172a;
      color: #f8fafc;
      border: 1px solid ${accentColor};
      border-radius: 9999px;
      padding: 10px 18px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.4), 0 8px 10px -6px rgba(0, 0, 0, 0.2);
      display: flex;
      align-items: center;
      gap: 8px;
      pointer-events: auto;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    `;
    pill.innerHTML = `
      <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${accentColor};animation:pulse 1.5s infinite;"></span>
      <span>⚡ SignalOS ${channelName}: Initializing...</span>
    `;
    document.body.appendChild(pill);
    return pill;
  }

  function updateStatus(pill, text, color = '#10b981') {
    if (!pill) return;
    pill.style.borderColor = color;
    pill.innerHTML = `
      <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${color};"></span>
      <span>${text}</span>
    `;
  }

  // ==========================================
  // 1. WHATSAPP WEB DISPATCHER
  // ==========================================
  if (host.includes('whatsapp.com')) {
    const urlParams = new URLSearchParams(window.location.search);
    const hasPhone = urlParams.has('phone');
    const hasText = urlParams.has('text');

    if (!hasPhone && !hasText) return;

    const pill = createPill('WhatsApp', '#10b981');
    let hasDispatched = false;
    let attempts = 0;
    const maxAttempts = 60;

    const checkInterval = setInterval(() => {
      attempts++;

      // Check for invalid number dialog
      const dialogs = document.querySelectorAll('div[data-animate-modal-body="true"], div[role="dialog"]');
      for (const d of dialogs) {
        if (d.textContent && (d.textContent.includes('invalid') || d.textContent.includes('Phone number shared via url is invalid'))) {
          clearInterval(checkInterval);
          updateStatus(pill, '⚠️ Phone number not registered on WhatsApp', '#ef4444');
          return;
        }
      }

      // Check for Send button
      const sendButton =
        document.querySelector('button[aria-label="Send"]') ||
        document.querySelector('button[data-tab="11"]') ||
        document.querySelector('span[data-icon="send"]')?.closest('button') ||
        document.querySelector('footer button:has(span[data-icon="send"])');

      const inputArea =
        document.querySelector('footer div[contenteditable="true"]') ||
        document.querySelector('div[contenteditable="true"][data-tab="10"]') ||
        document.querySelector('div[contenteditable="true"][role="textbox"]');

      if (sendButton && !hasDispatched) {
        hasDispatched = true;
        clearInterval(checkInterval);

        updateStatus(pill, '⚡ Message loaded! Sending in 1 second...', '#f59e0b');

        setTimeout(() => {
          try {
            if (inputArea) inputArea.focus();
            sendButton.click();

            if (inputArea) {
              const enterEvt = new KeyboardEvent('keydown', {
                key: 'Enter',
                code: 'Enter',
                keyCode: 13,
                which: 13,
                bubbles: true,
                cancelable: true
              });
              inputArea.dispatchEvent(enterEvt);
            }

            updateStatus(pill, '✅ WhatsApp Outreach Sent Successfully!', '#10b981');

            chrome.storage?.local?.get(['autoCloseTab'], (res) => {
              if (res?.autoCloseTab !== false) {
                setTimeout(() => {
                  updateStatus(pill, 'Closing tab in 2s...', '#3b82f6');
                  setTimeout(() => window.close(), 2000);
                }, 2000);
              }
            });
          } catch (err) {
            console.error('[SignalOS] WhatsApp dispatch error:', err);
            updateStatus(pill, '⚠️ Please click send button', '#f59e0b');
          }
        }, 1000);
      } else if (attempts >= maxAttempts) {
        clearInterval(checkInterval);
        if (!hasDispatched) {
          updateStatus(pill, '⚡ Chat loaded. Click send or press Enter.', '#3b82f6');
        }
      }
    }, 500);
  }

  // ==========================================
  // 2. INSTAGRAM DIRECT MESSAGE DISPATCHER
  // ==========================================
  if (host.includes('instagram.com') || host.includes('ig.me')) {
    const pill = createPill('Instagram DM', '#ec4899');
    let hasSentIg = false;

    // Check if on user profile page with "Message" button
    const messageProfileBtn = Array.from(document.querySelectorAll('div[role="button"], button')).find(
      (el) => el.textContent && el.textContent.trim() === 'Message'
    );

    if (messageProfileBtn) {
      updateStatus(pill, '📸 Profile detected! Opening DM thread...', '#ec4899');
      setTimeout(() => {
        messageProfileBtn.click();
      }, 800);
    }

    // In Instagram Direct Chat: Watch for message input
    let igAttempts = 0;
    const igInterval = setInterval(() => {
      igAttempts++;

      const igInput =
        document.querySelector('div[contenteditable="true"][role="textbox"][aria-label="Message"]') ||
        document.querySelector('div[contenteditable="true"][role="textbox"]') ||
        document.querySelector('textarea[placeholder="Message..."]');

      const sendBtn = Array.from(document.querySelectorAll('div[role="button"], button')).find(
        (el) => el.textContent && el.textContent.trim() === 'Send'
      );

      if (sendBtn && !hasSentIg) {
        hasSentIg = true;
        clearInterval(igInterval);
        updateStatus(pill, '📸 Pitch loaded! Sending Instagram DM...', '#f59e0b');
        setTimeout(() => {
          sendBtn.click();
          updateStatus(pill, '✅ Instagram DM Outreach Sent Successfully!', '#10b981');
        }, 1000);
      } else if (igInput && !hasSentIg) {
        // Message input focused & ready for paste
        updateStatus(pill, '📸 DM chat open! Press Ctrl+V & Enter to send pitch.', '#ec4899');
        igInput.focus();
      }

      if (igAttempts > 40) {
        clearInterval(igInterval);
      }
    }, 500);
  }
})();
