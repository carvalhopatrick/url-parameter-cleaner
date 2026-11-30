/*
  Configuration for URL parameter removal.
  
  You can add more rules here. The key (e.g., 'www.youtube.com') is matched
  against the website's hostname.
*/
const rules = {
  // --- Add more rules here ---
  // Example for another site to remove tracking parameters:
  // 'example.com': {
  //   pathContains: '/product', // Optional: only on product pages
  //   paramsToRemove: ['utm_source', 'utm_medium', 'tracking_id']
  // }

  'www.youtube.com': {
    pathContains: '/watch', // Only run on /watch pages
    requiredParams: {
      'list': 'WL' // Only run if 'list' parameter is 'WL'
    },
    paramsToRemove: ['list', 'index'] // Parameters to remove
  },
  
  'www.reddit.com': {
    paramsToRemove: ['tl'] // Parameters to remove
  },
};

// --- This part builds the filters for efficiency ---
const urlFilters = Object.keys(rules).map(host => {
  const rule = rules[host];
  const filter = { hostContains: host };
  
  if (rule.pathContains) {
    filter.pathContains = rule.pathContains;
  }
  
  // This creates a basic filter to check for required params
  if (rule.requiredParams) {
    filter.queryContains = Object.keys(rule.requiredParams)[0] + '=' + Object.values(rule.requiredParams)[0];
  }
  return filter;
});


/**
 * @name cleanUrl
 * @description Checks a URL against the rules and updates the tab if needed.
 * @param {string} url The URL of the tab.
 * @param {number} tabId The ID of the tab.
 */
function cleanUrl(url, tabId) {
  try {
    const urlObj = new URL(url);
    const host = urlObj.hostname;

    // Find a matching rule for the current website
    const rule = rules[host];
    if (!rule) {
      return; // No rule for this host
    }

    // Check if the path matches (if a path rule exists)
    if (rule.pathContains && !urlObj.pathname.includes(rule.pathContains)) {
      return; // Path doesn't match
    }

    // Check if all required parameters are present
    let hasRequiredParams = true;
    if (rule.requiredParams) {
      for (const key in rule.requiredParams) {
        if (urlObj.searchParams.get(key) !== rule.requiredParams[key]) {
          hasRequiredParams = false;
          break;
        }
      }
    }
    if (!hasRequiredParams) {
      return; // Missing a required parameter, so we don't run
    }

    // --- If all checks pass, remove the unwanted parameters ---
    
    let urlWasModified = false;
    const newUrl = new URL(url); // Create a copy to modify
    
    rule.paramsToRemove.forEach(param => {
      if (newUrl.searchParams.has(param)) {
        newUrl.searchParams.delete(param);
        urlWasModified = true;
      }
    });

    // Only update the tab if the URL actually changed
    if (urlWasModified) {
      const newUrlString = newUrl.toString();
      if (url !== newUrlString) {
        console.log(`URL Cleaner: ${url} -> ${newUrlString}`);
        // This is where the magic happens: update the tab's URL
        browser.tabs.update(tabId, { url: newUrlString });
      }
    }

  } catch (error) {
    console.error(`URL Cleaner Error: ${error}`);
  }
}

// --- Event Listeners ---
// These tell Chrome to run our cleanUrl function when a URL changes.

// 1. Catches new page loads
browser.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId === 0) { // Only run for the main page, not iframes
    cleanUrl(details.url, details.tabId);
  }
}, { url: urlFilters }); // Apply our generated filters for efficiency

// 2. Catches client-side navigations (important for sites like YouTube)
browser.webNavigation.onHistoryStateUpdated.addListener((details) => {
  if (details.frameId === 0) { // Only run for the main page
    cleanUrl(details.url, details.tabId);
  }
}, { url: urlFilters }); // Apply our generated filters
