import { DEFAULT_SETTINGS } from './defaults.js';

const TEXT_FIELDS = ['baseUrl', 'apiKey', 'model', 'instructions'];
const field = id => document.getElementById(id);

async function load() {
    const settings = { ...DEFAULT_SETTINGS, ...(await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS))) };
    TEXT_FIELDS.forEach($_ => { field($_).value = settings[$_]; });
    field('sites').value = settings.sites.join('\n');
}

async function save() {
    const settings = Object.fromEntries(TEXT_FIELDS.map($_ => [$_, field($_).value.trim()]));
    settings.sites = field('sites').value.split('\n').map($_ => $_.trim()).filter(Boolean);
    await chrome.storage.local.set(settings);
    await chrome.storage.local.remove('verdictCache');
    field('status').textContent = 'Saved. Earlier verdicts forgotten, so pages are judged afresh.';
}

field('save').addEventListener('click', save);
load();
