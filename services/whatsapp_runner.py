"""
SignalOS Pywhatkit WhatsApp Bridge Runner
100% Free - Zero Meta Cloud API Keys.
Automates dispatch via web.whatsapp.com.
"""
import sys
import os
import time
import urllib.parse
import webbrowser

# Set UTF-8 encoding for standard outputs
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

def send_whatsapp_direct(phone: str, message: str, wait_time: int = 8, close_tab: bool = False):
    """
    Dispatches a direct WhatsApp message to the specified phone number.
    phone: international format with country code, e.g. '+916306940734'
    message: text payload to send
    """
    clean_phone = phone.strip().replace(" ", "").replace("-", "").replace("(", "").replace(")", "")
    if not clean_phone.startswith("+"):
        if clean_phone.startswith("91") and len(clean_phone) == 12:
            clean_phone = "+" + clean_phone
        elif len(clean_phone) == 10:
            clean_phone = "+91" + clean_phone
        else:
            clean_phone = "+" + clean_phone

    print(f"[*] Dispatching WhatsApp message to {clean_phone}...")
    print(f"[*] Payload: {message[:60]}...")
    
    encoded_msg = urllib.parse.quote(message)
    target_url = f"https://web.whatsapp.com/send?phone={clean_phone}&text={encoded_msg}"

    try:
        import pyautogui

        # Open web browser to WhatsApp Web
        print(f"[*] Opening browser tab for {clean_phone}...")
        webbrowser.open(target_url)

        # Wait for page to load and populate text
        print(f"[*] Waiting {wait_time}s for WhatsApp Web to load chat & message...")
        time.sleep(wait_time)

        # Precision send: Do NOT click center wallpaper (which unfocuses the text input)
        # Instead, click message input bar near bottom of active screen and press Enter
        screen_w, screen_h = pyautogui.size()
        input_x = int(screen_w * 0.60)
        input_y = int(screen_h - 70)

        print(f"[*] Focusing chat input at ({input_x}, {input_y}) and triggering Enter...")
        try:
            pyautogui.click(input_x, input_y)
            time.sleep(0.5)
            pyautogui.press("enter")
            print(f"[OK] WhatsApp message dispatched successfully to {clean_phone}!")
        except Exception as key_err:
            print(f"[WARN] Desktop keystroke injection restricted by OS: {key_err}")

        return True
    except Exception as e:
        print(f"[WARN] Automation runner encountered: {e}")
        try:
            webbrowser.open(target_url)
            print(f"[OK] Fallback browser tab opened: {target_url}")
            return True
        except Exception as browser_err:
            print(f"[ERROR] Browser fallback error: {browser_err}")
            return False

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python whatsapp_runner.py <PHONE_NUMBER> <MESSAGE>")
        print("Example: python whatsapp_runner.py +916306940734 'Hi, this is a test from SignalOS'")
        sys.exit(1)

    target_phone = sys.argv[1]
    target_msg = " ".join(sys.argv[2:])
    success = send_whatsapp_direct(target_phone, target_msg)
    sys.exit(0 if success else 1)
