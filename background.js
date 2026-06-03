'use strict';

const DEFAULT_SETTINGS = {
  autoUnblock: false,
  fullUnlock: false,
  whitelist: [],
  blacklist: []
};

const tabInfoCache = new Map();

// Initialize
chrome.runtime.onInstalled.addListener(function() {
  chrome.storage.sync.get(['settings'], function(result) {
    if (!result.settings) {
      chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    }
  });
  chrome.contextMenus.create({
    id: 'toggleClickPhantom',
    title: 'Toggle ClickPhantom',
    contexts: ['all']
  });
});

chrome.contextMenus.onClicked.addListener(function(info, tab) {
  if (info.menuItemId === 'toggleClickPhantom') {
    toggleTab(tab.id);
  }
});

chrome.tabs.onActivated.addListener(function(activeInfo) {
  updateIcon(activeInfo.tabId);
});

chrome.tabs.onUpdated.addListener(function(tabId, changeInfo, tab) {
  if (changeInfo.url) {
    tabInfoCache.set(tabId, { url: tab.url, domain: new URL(tab.url).hostname });
  }
  if (changeInfo.status === 'complete') {
    updateIcon(tabId);
  }
});

chrome.tabs.onRemoved.addListener(function(tabId) {
  tabInfoCache.delete(tabId);
  chrome.storage.local.get(['tabStates'], function(result) {
    if (result.tabStates && result.tabStates[tabId]) {
      delete result.tabStates[tabId];
      chrome.storage.local.set({ tabStates: result.tabStates });
    }
  });
});

chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
  if (message.action === 'getStatus') {
    (async function() {
      const status = await getTabStatus(sender.tab ? sender.tab.id : null, message.domain, message.url);
      sendResponse(status);
    })();
    return true;
  } else if (message.action === 'contentReady') {
    updateIcon(sender.tab.id);
    sendResponse({ ok: true });
  } else if (message.action === 'toggle') {
    (async function() {
      const newState = await toggleTab(message.tabId);
      sendResponse(newState);
    })();
    return true;
  } else if (message.action === 'getTabState') {
    (async function() {
      const state = await getTabStatus(message.tabId, message.domain);
      sendResponse(state);
    })();
    return true;
  } else if (message.action === 'updateSettings') {
    (async function() {
      await chrome.storage.sync.set({ settings: message.settings });
      broadcastUpdate();
      sendResponse({ ok: true });
    })();
    return true;
  }
});

async function getSettings() {
  const result = await chrome.storage.sync.get(['settings']);
  return result.settings || DEFAULT_SETTINGS;
}

async function getTabStateFromStorage(tabId) {
  const result = await chrome.storage.local.get(['tabStates']);
  const tabStates = result.tabStates || {};
  return tabStates[tabId] || { active: false };
}

async function setTabStateInStorage(tabId, state) {
  const result = await chrome.storage.local.get(['tabStates']);
  const tabStates = result.tabStates || {};
  tabStates[tabId] = state;
  await chrome.storage.local.set({ tabStates: tabStates });
}

async function getTabStatus(tabId, domain, url) {
  const settings = await getSettings();
  const tabState = await getTabStateFromStorage(tabId);

  if (settings.autoUnblock) {
    const isBlacklisted = settings.blacklist.some(function(d) {
      return domain.includes(d) || d.includes(domain);
    });
    return {
      active: !isBlacklisted,
      fullUnlock: settings.fullUnlock
    };
  } else {
    const isWhitelisted = settings.whitelist.some(function(d) {
      return domain.includes(d) || d.includes(domain);
    });
    return {
      active: isWhitelisted || tabState.active,
      fullUnlock: settings.fullUnlock
    };
  }
}

async function toggleTab(tabId) {
  const settings = await getSettings();
  const current = await getTabStateFromStorage(tabId);
  const newState = { active: !current.active };
  await setTabStateInStorage(tabId, newState);

  try {
    await chrome.tabs.sendMessage(tabId, {
      action: 'updateStatus',
      status: { active: newState.active, fullUnlock: settings.fullUnlock }
    });
  } catch(e) {}

  updateIcon(tabId);
  return newState;
}

async function updateIcon(tabId) {
  if (!tabId) return;
  const info = tabInfoCache.get(tabId);
  if (!info) return;

  try {
    const status = await getTabStatus(tabId, info.domain, info.url);
    const suffix = status.active ? '' : '-gray';
    await chrome.action.setIcon({
      tabId: tabId,
      path: {
        16: 'icons/icon16' + suffix + '.png',
        32: 'icons/icon32' + suffix + '.png'
      }
    });
    await chrome.action.setBadgeText({ tabId: tabId, text: status.active ? 'ON' : '' });
    await chrome.action.setBadgeBackgroundColor({ tabId: tabId, color: '#6366f1' });
  } catch(e) {}
}

async function broadcastUpdate() {
  const settings = await getSettings();
  const tabs = await chrome.tabs.query({});
  for (const tab of tabs) {
    try {
      const domain = new URL(tab.url).hostname;
      const status = await getTabStatus(tab.id, domain, tab.url);
      await chrome.tabs.sendMessage(tab.id, {
        action: 'updateStatus',
        status: status
      });
      updateIcon(tab.id);
    } catch(e) {}
  }
}