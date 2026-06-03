document.addEventListener('DOMContentLoaded', async function() {
  const autoUnblock = document.getElementById('autoUnblock');
  const fullUnlock = document.getElementById('fullUnlock');
  const saveBtn = document.getElementById('saveBtn');
  const saveStatus = document.getElementById('saveStatus');

  const whitelistInput = document.getElementById('whitelistInput');
  const addWhitelist = document.getElementById('addWhitelist');
  const whitelistList = document.getElementById('whitelistList');

  const blacklistInput = document.getElementById('blacklistInput');
  const addBlacklist = document.getElementById('addBlacklist');
  const blacklistList = document.getElementById('blacklistList');

  const tabBtns = document.querySelectorAll('.tab-btn');
  const whitelistTab = document.getElementById('whitelistTab');
  const blacklistTab = document.getElementById('blacklistTab');

  let settings = {
    autoUnblock: false,
    fullUnlock: false,
    whitelist: [],
    blacklist: []
  };

  async function loadSettings() {
    const result = await chrome.storage.sync.get(['settings']);
    if (result.settings) {
      settings = Object.assign({}, settings, result.settings);
    }
    autoUnblock.checked = settings.autoUnblock;
    fullUnlock.checked = settings.fullUnlock;
    renderLists();
  }

  function renderLists() {
    whitelistList.innerHTML = '';
    settings.whitelist.forEach(function(domain, index) {
      const li = document.createElement('li');
      li.innerHTML = '<span>' + escapeHtml(domain) + '</span><button data-index="' + index + '" data-list="whitelist">&#x2715;</button>';
      whitelistList.appendChild(li);
    });

    blacklistList.innerHTML = '';
    settings.blacklist.forEach(function(domain, index) {
      const li = document.createElement('li');
      li.innerHTML = '<span>' + escapeHtml(domain) + '</span><button data-index="' + index + '" data-list="blacklist">&#x2715;</button>';
      blacklistList.appendChild(li);
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  tabBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      tabBtns.forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      const tab = btn.dataset.tab;
      if (tab === 'whitelist') {
        whitelistTab.classList.remove('hidden');
        blacklistTab.classList.add('hidden');
      } else {
        whitelistTab.classList.add('hidden');
        blacklistTab.classList.remove('hidden');
      }
    });
  });

  function addDomain(list, input) {
    const domain = input.value.trim().toLowerCase();
    if (!domain) return;
    if (settings[list].includes(domain)) {
      input.value = '';
      return;
    }
    settings[list].push(domain);
    input.value = '';
    renderLists();
  }

  addWhitelist.addEventListener('click', function() { addDomain('whitelist', whitelistInput); });
  whitelistInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') addDomain('whitelist', whitelistInput);
  });

  addBlacklist.addEventListener('click', function() { addDomain('blacklist', blacklistInput); });
  blacklistInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') addDomain('blacklist', blacklistInput);
  });

  document.addEventListener('click', function(e) {
    if (e.target.tagName === 'BUTTON' && e.target.dataset.index !== undefined) {
      const list = e.target.dataset.list;
      const index = parseInt(e.target.dataset.index);
      settings[list].splice(index, 1);
      renderLists();
    }
  });

  saveBtn.addEventListener('click', async function() {
    settings.autoUnblock = autoUnblock.checked;
    settings.fullUnlock = fullUnlock.checked;

    await chrome.storage.sync.set({ settings: settings });

    await chrome.runtime.sendMessage({
      action: 'updateSettings',
      settings: settings
    });

    saveStatus.textContent = 'Saved!';
    setTimeout(function() { saveStatus.textContent = ''; }, 2500);
  });

  loadSettings();
});