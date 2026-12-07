let state = null;

function getState() {
  return (state ??= loadRules());
}

browser.storage.onChanged.addListener((changes, area) => {
  if (area === 'local') {
    state = null;
  }
});

async function handle(details) {
  if (details.frameId !== 0) {
    return;
  }

  try {
    const { rules, globalEnabled } = await getState();
    if (!globalEnabled) {
      return;
    }

    const newUrl = applyRules(details.url, rules);
    if (newUrl) {
      console.log(`URL Cleaner: ${details.url} -> ${newUrl}`);
      browser.tabs.update(details.tabId, { url: newUrl });
    }
  } catch (error) {
    console.error(`URL Cleaner Error: ${error}`);
  }
}

const navFilter = { url: [{ schemes: ['http', 'https'] }] };

browser.webNavigation.onCommitted.addListener(handle, navFilter);
browser.webNavigation.onHistoryStateUpdated.addListener(handle, navFilter);

browser.runtime.onInstalled.addListener(() => {
  getState();
});
