document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('autoCloseToggle');

  chrome.storage?.local?.get(['autoCloseTab'], (res) => {
    if (res && typeof res.autoCloseTab === 'boolean') {
      toggle.checked = res.autoCloseTab;
    }
  });

  toggle.addEventListener('change', () => {
    chrome.storage?.local?.set({ autoCloseTab: toggle.checked });
  });
});
