"""
SignalOS Hostinger SMTP & IMAP Mail Bridge
Dispatches outbound cold emails through Hostinger SMTP with DKIM/SPF alignment,
appends a copy to Hostinger Webmail's INBOX.Sent folder, and fetches inbound replies.
"""
import sys
import smtplib
import imaplib
import email
import email.utils
import json
import time
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

HOSTINGER_SMTP_HOST = "smtp.hostinger.com"
HOSTINGER_SMTP_PORT = 465
HOSTINGER_IMAP_HOST = "imap.hostinger.com"
HOSTINGER_IMAP_PORT = 993

DEFAULT_EMAIL = "hello@devacia.com"
DEFAULT_PASSWORD = "d[KO]bRw5!O"

def send_hostinger_email(sender_email: str, sender_password: str, recipient_email: str, subject: str, body: str):
    """
    1. Sends an outbound email via Hostinger SSL SMTP (port 465).
    2. Appends the sent email to Hostinger IMAP 'INBOX.Sent' so it appears in Hostinger Webmail Sent folder.
    """
    print(f"[*] Dispatching via {HOSTINGER_SMTP_HOST}:{HOSTINGER_SMTP_PORT} as {sender_email} to {recipient_email}...")
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = f"Laraib Asjad | Devacia <{sender_email}>"
        msg["To"] = recipient_email
        msg["Date"] = email.utils.formatdate(localtime=True)
        msg["Message-ID"] = email.utils.make_msgid(domain="devacia.com")

        # Attach plain text
        part = MIMEText(body, "plain", "utf-8")
        msg.attach(part)
        raw_msg = msg.as_bytes()

        # Step 1: SMTP send
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL(HOSTINGER_SMTP_HOST, HOSTINGER_SMTP_PORT, context=context) as server:
            server.login(sender_email, sender_password)
            server.sendmail(sender_email, recipient_email, raw_msg)

        print(f"[OK] Email dispatched successfully to {recipient_email} via Hostinger SMTP!")

        # Step 2: Append to INBOX.Sent folder in Hostinger Webmail
        try:
            with imaplib.IMAP4_SSL(HOSTINGER_IMAP_HOST, HOSTINGER_IMAP_PORT, ssl_context=context) as mail:
                mail.login(sender_email, sender_password)
                status, res = mail.append("INBOX.Sent", "\\Seen", imaplib.Time2Internaldate(time.time()), raw_msg)
                print(f"[OK] Appended copy to Hostinger Webmail INBOX.Sent folder: {status}")
        except Exception as imap_err:
            print(f"[WARN] Could not append to INBOX.Sent folder: {imap_err}")

        return True
    except Exception as e:
        print(f"[ERROR] Hostinger SMTP Error: {e}")
        return False

def check_hostinger_replies(mailbox_email: str, mailbox_password: str, limit: int = 5):
    """
    Checks recent messages in the Hostinger mailbox via SSL IMAP (port 993).
    """
    print(f"[*] Checking inbound replies on {HOSTINGER_IMAP_HOST}:{HOSTINGER_IMAP_PORT} for {mailbox_email}...")
    try:
        context = ssl.create_default_context()
        with imaplib.IMAP4_SSL(HOSTINGER_IMAP_HOST, HOSTINGER_IMAP_PORT, ssl_context=context) as mail:
            mail.login(mailbox_email, mailbox_password)
            mail.select("INBOX")

            status, messages = mail.search(None, "ALL")
            mail_ids = messages[0].split()
            recent_ids = mail_ids[-limit:] if len(mail_ids) >= limit else mail_ids

            replies = []
            for m_id in reversed(recent_ids):
                status, data = mail.fetch(m_id, "(RFC822)")
                for response_part in data:
                    if isinstance(response_part, tuple):
                        msg = email.message_from_bytes(response_part[1])
                        subject = msg.get("Subject", "(No Subject)")
                        sender = msg.get("From", "Unknown")
                        date = msg.get("Date", "")
                        print(f"  -> [{date}] From: {sender} | Subject: {subject}")
                        replies.append({"from": sender, "subject": subject, "date": date})

            print(f"[OK] Successfully retrieved {len(replies)} recent messages from Hostinger inbox.")
            return replies
    except Exception as e:
        print(f"[ERROR] Hostinger IMAP Error: {e}")
        return []

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage to Send Email: python hostinger_mailer.py send <RECIPIENT_EMAIL> [SUBJECT] [BODY] [SENDER_EMAIL] [SENDER_PASSWORD]")
        print("Usage to Check Inbox: python hostinger_mailer.py check [MAILBOX_EMAIL] [MAILBOX_PASSWORD]")
        sys.exit(1)

    action = sys.argv[1].lower()

    if action == "send":
        r_email = sys.argv[2] if len(sys.argv) > 2 else "ayanumohd183@gmail.com"
        sub = sys.argv[3] if len(sys.argv) > 3 else "Devacia Lead Intelligence - Test Ping"
        text = sys.argv[4] if len(sys.argv) > 4 else "Hi,\n\nThis is a verified test dispatch from SignalOS Hostinger SMTP.\n\nBest regards,\nLaraib Asjad\nDevacia (devacia.com)"
        s_email = sys.argv[5] if len(sys.argv) > 5 else DEFAULT_EMAIL
        s_pass = sys.argv[6] if len(sys.argv) > 6 else DEFAULT_PASSWORD

        success = send_hostinger_email(s_email, s_pass, r_email, sub, text)
        sys.exit(0 if success else 1)

    elif action == "check":
        s_email = sys.argv[2] if len(sys.argv) > 2 else DEFAULT_EMAIL
        s_pass = sys.argv[3] if len(sys.argv) > 3 else DEFAULT_PASSWORD
        replies = check_hostinger_replies(s_email, s_pass)
        print(json.dumps(replies, indent=2))
        sys.exit(0)
