document.addEventListener('DOMContentLoaded', async function() {
  const toggleBtn = document.getElementById('toggleBtn');
  const toggleIcon = document.getElementById('toggleIcon');
  const toggleText = document.getElementById('toggleText');
  const statusIndicator = document.getElementById('statusIndicator');
  const statusText = document.getElementById('statusText');
  const statusCard = document.getElementById('statusCard');
  const domainText = document.getElementById('domainText');
  const hintText = document.getElementById('hintText');
  const settingsLink = document.getElementById('settingsLink');

  let currentTab = null;
  let currentState = null;

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTab = tabs[0];
    if (!currentTab || !currentTab.url || currentTab.url.startsWith('chrome://') || currentTab.url.startsWith('edge://') || currentTab.url.startsWith('about:')) {
      toggleBtn.disabled = true;
      toggleText.textContent = 'Not available';
      statusText.textContent = 'N/A';
      domainText.textContent = 'Internal page';
      hintText.textContent = 'ClickPhantom does not run on browser internal pages.';
      return;
    }

    const domain = new URL(currentTab.url).hostname;
    domainText.textContent = 'Domain: ' + domain;

    const response = await chrome.runtime.sendMessage({
      action: 'getTabState',
      tabId: currentTab.id,
      domain: domain
    });

    currentState = response || { active: false };
    updateUI(currentState);
  } catch(e) {
    statusText.textContent = 'Error loading state';
    console.error(e);
  }

  function updateUI(state) {
    if (state.active) {
      toggleBtn.classList.add('active');
      toggleIcon.textContent = '\uD83D\uDD13';
      toggleText.textContent = 'Disable Unblock';
      statusIndicator.classList.add('active');
      statusIndicator.classList.remove('inactive');
      statusText.textContent = '\uD83D\uDD13 Unblock Active';
      statusCard.classList.add('active');
      statusCard.classList.remove('inactive');
      hintText.textContent = 'Right-click, select, copy, and drag are restored on this page.';
    } else {
      toggleBtn.classList.remove('active');
      toggleIcon.textContent = '\uD83D\uDD12';
      toggleText.textContent = 'Enable Unblock';
      statusIndicator.classList.remove('active');
      statusIndicator.classList.add('inactive');
      statusText.textContent = '\uD83D\uDD12 Unblock Disabled';
      statusCard.classList.remove('active');
      statusCard.classList.add('inactive');
      hintText.textContent = 'Site restrictions are in effect. Toggle to restore interactions.';
    }
  }

  toggleBtn.addEventListener('click', async function() {
    if (!currentTab || toggleBtn.disabled) return;
    toggleBtn.disabled = true;

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'toggle',
        tabId: currentTab.id
      });
      currentState = response;
      updateUI(currentState);
    } catch(e) {
      console.error(e);
    } finally {
      toggleBtn.disabled = false;
    }
  });

  settingsLink.addEventListener('click', function(e) {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
});