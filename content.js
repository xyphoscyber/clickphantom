(function() {
  'use strict';

  if (window.__clickphantomContentInjected) return;
  window.__clickphantomContentInjected = true;

  function injectMainScript() {
    if (document.getElementById('__clickphantom-script')) return;
    const script = document.createElement('script');
    script.id = '__clickphantom-script';
    script.src = chrome.runtime.getURL('inject.js');
    script.onload = function() { this.remove(); };
    const target = document.head || document.documentElement;
    if (target) {
      target.appendChild(script);
    } else {
      const obs = new MutationObserver(function() {
        const t = document.head || document.documentElement;
        if (t) {
          obs.disconnect();
          t.appendChild(script);
        }
      });
      obs.observe(document, { childList: true });
    }
  }

  injectMainScript();

  function getDomain() {
    try {
      return new URL(location.href).hostname;
    } catch(e) {
      return location.hostname;
    }
  }

  async function checkActive() {
    const domain = getDomain();
    return new Promise(function(resolve) {
      chrome.runtime.sendMessage({ action: 'getStatus', domain: domain, url: location.href }, function(response) {
        if (chrome.runtime.lastError) {
          resolve({ active: false, fullUnlock: false });
        } else {
          resolve(response || { active: false, fullUnlock: false });
        }
      });
    });
  }

  function sendSettings(status) {
    window.postMessage({ source: 'clickphantom', action: 'updateSettings', settings: status }, '*');
  }

  async function init() {
    const status = await checkActive();
    sendSettings(status);

    chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
      if (message.action === 'updateStatus') {
        sendSettings(message.status);
        sendResponse({ ok: true });
      }
      return true;
    });

    chrome.runtime.sendMessage({ action: 'contentReady', domain: getDomain(), url: location.href });
  }

  init();

  // SPA navigation detection
  let lastUrl = location.href;
  setInterval(function() {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      injectMainScript();
      init();
    }
  }, 1000);
})();