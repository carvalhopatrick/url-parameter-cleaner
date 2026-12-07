const DEFAULT_RULES = [
  {
    id: 'default-youtube-wl',
    enabled: true,
    host: 'youtube.com',
    pathContains: '/watch',
    requiredParams: [{ key: 'list', value: 'WL' }],
    params: ['list', 'index'],
    note: "Don't open Watch Later playlist sidebar"
  },
  {
    id: 'default-reddit-tl',
    enabled: true,
    host: 'reddit.com',
    pathContains: '',
    requiredParams: [],
    params: ['tl'],
    note: 'Disable auto-translation'
  }
];

function normalizeHost(input) {
  if (typeof input !== 'string') {
    return '';
  }
  let host = input.trim().toLowerCase();
  if (!host) {
    return '';
  }
  if (host === '*') {
    return '*';
  }

  if (host.includes('://')) {
    try {
      host = new URL(host).hostname.toLowerCase();
    } catch {
      return '';
    }
  } else {
    const slashIndex = host.indexOf('/');
    if (slashIndex !== -1) {
      host = host.slice(0, slashIndex);
    }
    const colonIndex = host.indexOf(':');
    if (colonIndex !== -1) {
      host = host.slice(0, colonIndex);
    }
  }

  if (host.startsWith('*.')) {
    host = host.slice(2);
  }

  if (!host || !/^[a-z0-9.-]+$/.test(host)) {
    return '';
  }

  return host;
}

function parseParamList(str) {
  if (typeof str !== 'string') {
    return [];
  }
  const seen = new Set();
  const result = [];
  for (const part of str.split(/[\s,]+/)) {
    const trimmed = part.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

function parseConditions(str) {
  if (typeof str !== 'string') {
    return [];
  }
  const result = [];
  for (const part of str.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) {
      result.push({ key: trimmed, value: null });
    } else {
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim();
      if (key) {
        result.push({ key, value });
      }
    }
  }
  return result;
}

function hostMatches(ruleHost, hostname) {
  if (!ruleHost || !hostname) {
    return false;
  }
  return ruleHost === '*' || hostname === ruleHost || hostname.endsWith('.' + ruleHost);
}

function applyRules(url, rules) {
  try {
    const originalUrl = new URL(url);
    if (originalUrl.protocol !== 'http:' && originalUrl.protocol !== 'https:') {
      return null;
    }

    const hostname = originalUrl.hostname.toLowerCase();
    const pathname = originalUrl.pathname;
    const workingUrl = new URL(url);

    for (const rule of rules) {
      if (!rule || !rule.enabled) {
        continue;
      }
      if (!hostMatches(rule.host, hostname)) {
        continue;
      }
      if (rule.pathContains && !pathname.includes(rule.pathContains)) {
        continue;
      }

      const required = Array.isArray(rule.requiredParams) ? rule.requiredParams : [];
      const conditionsMet = required.every(cond => {
        if (!cond || !cond.key) {
          return true;
        }
        if (cond.value === null || cond.value === undefined) {
          return originalUrl.searchParams.has(cond.key);
        }
        return originalUrl.searchParams.get(cond.key) === cond.value;
      });
      if (!conditionsMet) {
        continue;
      }

      const params = Array.isArray(rule.params) ? rule.params : [];
      for (const param of params) {
        workingUrl.searchParams.delete(param);
      }
    }

    const result = workingUrl.toString();
    return result === url ? null : result;
  } catch {
    return null;
  }
}

async function loadRules() {
  const stored = await browser.storage.local.get(['rules', 'globalEnabled']);
  let rules = stored.rules;
  if (rules === undefined) {
    rules = DEFAULT_RULES.map(rule => ({
      ...rule,
      requiredParams: rule.requiredParams.map(c => ({ ...c })),
      params: [...rule.params]
    }));
    await browser.storage.local.set({ rules });
  }
  return {
    rules,
    globalEnabled: stored.globalEnabled !== false
  };
}

async function saveRules(rules) {
  await browser.storage.local.set({ rules });
}

if (typeof module !== 'undefined') {
  module.exports = {
    normalizeHost,
    parseParamList,
    parseConditions,
    hostMatches,
    applyRules,
    DEFAULT_RULES
  };
}
