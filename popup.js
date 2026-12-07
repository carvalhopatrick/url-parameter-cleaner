const globalToggle = document.getElementById('global-toggle');
const addForm = document.getElementById('add-form');
const hostInput = document.getElementById('host-input');
const paramsInput = document.getElementById('params-input');
const pathInput = document.getElementById('path-input');
const conditionsInput = document.getElementById('conditions-input');
const noteInput = document.getElementById('note-input');
const formError = document.getElementById('form-error');
const ruleList = document.getElementById('rule-list');
const emptyState = document.getElementById('empty-state');

let currentRules = [];
let isGlobalEnabled = true;

function showError(message) {
  if (message) {
    formError.textContent = message;
    formError.hidden = false;
  } else {
    formError.textContent = '';
    formError.hidden = true;
  }
}

function buildRuleElement(rule) {
  const li = document.createElement('li');
  li.className = 'rule-item' + (rule.enabled ? '' : ' disabled');

  const left = document.createElement('div');
  left.className = 'rule-left';

  const switchLabel = document.createElement('label');
  switchLabel.className = 'switch';
  switchLabel.title = rule.enabled ? 'Disable rule' : 'Enable rule';

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = Boolean(rule.enabled);
  checkbox.addEventListener('change', async () => {
    rule.enabled = checkbox.checked;
    await saveRules(currentRules);
    render();
  });

  const slider = document.createElement('span');
  slider.className = 'slider';

  switchLabel.appendChild(checkbox);
  switchLabel.appendChild(slider);

  const info = document.createElement('div');
  info.className = 'rule-info';

  const hostEl = document.createElement('div');
  hostEl.className = 'rule-host';
  hostEl.textContent = rule.host === '*' ? '* (All websites)' : rule.host;
  info.appendChild(hostEl);

  const paramsEl = document.createElement('div');
  paramsEl.className = 'rule-params';
  for (const param of rule.params || []) {
    const chip = document.createElement('code');
    chip.className = 'param-chip';
    chip.textContent = param;
    paramsEl.appendChild(chip);
  }
  info.appendChild(paramsEl);

  const metaParts = [];
  if (rule.pathContains) {
    metaParts.push(`path: ${rule.pathContains}`);
  }
  if (Array.isArray(rule.requiredParams) && rule.requiredParams.length > 0) {
    const condText = rule.requiredParams
      .map(c => (c.value === null || c.value === undefined ? c.key : `${c.key}=${c.value}`))
      .join(', ');
    metaParts.push(`when: ${condText}`);
  }
  if (rule.note) {
    metaParts.push(rule.note);
  }

  if (metaParts.length > 0) {
    const metaEl = document.createElement('div');
    metaEl.className = 'rule-meta';
    metaEl.textContent = metaParts.join(' · ');
    info.appendChild(metaEl);
  }

  left.appendChild(switchLabel);
  left.appendChild(info);

  const deleteBtn = document.createElement('button');
  deleteBtn.type = 'button';
  deleteBtn.className = 'btn-delete';
  deleteBtn.title = 'Delete';
  deleteBtn.setAttribute('aria-label', `Delete rule for ${rule.host}`);
  deleteBtn.textContent = '×';
  deleteBtn.addEventListener('click', async () => {
    currentRules = currentRules.filter(r => r.id !== rule.id);
    await saveRules(currentRules);
    render();
  });

  li.appendChild(left);
  li.appendChild(deleteBtn);

  return li;
}

function render() {
  globalToggle.checked = isGlobalEnabled;
  document.body.classList.toggle('paused', !isGlobalEnabled);
  document.getElementById('status-text').textContent = isGlobalEnabled ? 'Active' : 'Paused';
  ruleList.classList.toggle('global-off', !isGlobalEnabled);

  while (ruleList.firstChild) {
    ruleList.removeChild(ruleList.firstChild);
  }

  if (currentRules.length === 0) {
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  for (const rule of currentRules) {
    ruleList.appendChild(buildRuleElement(rule));
  }
}

async function prefillCurrentTabHost() {
  try {
    const tabs = await browser.tabs.query({ active: true, currentWindow: true });
    if (tabs.length > 0 && tabs[0].url) {
      const url = new URL(tabs[0].url);
      if (url.protocol === 'http:' || url.protocol === 'https:') {
        hostInput.value = url.hostname;
      }
    }
  } catch {
    // Ignore if active tab URL is unavailable
  }
}

globalToggle.addEventListener('change', async () => {
  isGlobalEnabled = globalToggle.checked;
  await browser.storage.local.set({ globalEnabled: isGlobalEnabled });
  render();
});

addForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  showError('');

  const host = normalizeHost(hostInput.value);
  if (!host) {
    showError('Please enter a valid website hostname (e.g., example.com) or *.');
    hostInput.focus();
    return;
  }

  const params = parseParamList(paramsInput.value);
  if (params.length === 0) {
    showError('Please enter at least one parameter name to remove.');
    paramsInput.focus();
    return;
  }

  const pathContains = pathInput.value.trim();
  const requiredParams = parseConditions(conditionsInput.value);
  const note = noteInput.value.trim();

  const newRule = {
    id: crypto.randomUUID(),
    enabled: true,
    host,
    pathContains,
    requiredParams,
    params,
    note
  };

  currentRules.push(newRule);
  await saveRules(currentRules);

  paramsInput.value = '';
  pathInput.value = '';
  conditionsInput.value = '';
  noteInput.value = '';

  render();
});

async function init() {
  const state = await loadRules();
  currentRules = state.rules;
  isGlobalEnabled = state.globalEnabled;
  render();
  prefillCurrentTabHost();
}

init();
