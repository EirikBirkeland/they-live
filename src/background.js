import { DEFAULT_SETTINGS } from './defaults.js';
import { newest } from './newest.js';
import { noteVerdicts, showSiteHorror, siteStats } from './siteHorror.js';

const CACHE_KEY = 'verdictCache';
const CACHE_LIMIT = 3000;
const ANSWER_FORMAT = 'Answer with JSON only: {"verdicts": [{"id": 1, "label": null, "serious": true, "reason": null}, {"id": 2, "label": "KLIKKAGN", "serious": false, "reason": "a few words on why"}]}. One entry per numbered item; label and reason are null when the item passes. serious is true only for a passing item that is factual reporting on something that matters: politics, geopolitics, war and peace, the economy, security. Otherwise false.';

let cache = null;

chrome.runtime.onInstalled.addListener(async () => {
    const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
    const missing = Object.fromEntries(Object.entries(DEFAULT_SETTINGS).filter(([key]) => !(key in stored)));
    await chrome.storage.local.set(missing);
});

chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());

chrome.storage.onChanged.addListener(changes => {
    if (CACHE_KEY in changes && changes[CACHE_KEY].newValue === undefined) cache = {};
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status !== 'loading') return;
    showSiteHorror(tabId, tab.url).catch(error => console.warn('Saklighetsmåler: could not set the icon.', error));
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'OPEN_OPTIONS') {
        chrome.runtime.openOptionsPage();
        return false;
    }
    if (message.type === 'SITE_STATS') {
        siteStats(sender.url).then(sendResponse, error => sendResponse({ error: error.message }));
        return true;
    }
    if (message.type !== 'JUDGE') return false;
    judge(message.items).then(
        verdicts => {
            sendResponse({ verdicts });
            noteVerdicts(sender, message.items, verdicts).catch(error => console.warn('Saklighetsmåler: could not log the verdicts.', error));
        },
        error => sendResponse({ error: error.message }),
    );
    return true;
});

async function loadCache() {
    if (cache) return cache;
    const stored = await chrome.storage.local.get(CACHE_KEY);
    cache = stored[CACHE_KEY] || {};
    return cache;
}

async function judge(items) {
    const settings = await chrome.storage.local.get(['baseUrl', 'apiKey', 'model', 'instructions']);
    if (!settings.apiKey) throw new Error('no API key yet: set one on the options page.');
    await loadCache();

    const uncached = items.filter($_ => !($_.text in cache));
    if (uncached.length) {
        const verdicts = await askModel(settings, uncached.map($_ => $_.text));
        verdicts.forEach((verdict, index) => {
            if (verdict) cache[uncached[index].text] = { ...verdict, at: Date.now() };
        });
        cache = newest(cache, CACHE_LIMIT);
        await chrome.storage.local.set({ [CACHE_KEY]: cache });
    }
    return items.map($_ => cache[$_.text] || { label: null, serious: false, reason: null });
}

async function askModel(settings, texts) {
    const numbered = texts.map((text, index) => `${index + 1}. ${text}`).join('\n\n');
    const response = await fetch(`${settings.baseUrl.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${settings.apiKey}` },
        body: JSON.stringify({
            model: settings.model,
            temperature: 0.2,
            messages: [
                { role: 'system', content: `${settings.instructions}\n\n${ANSWER_FORMAT}` },
                { role: 'user', content: numbered },
            ],
        }),
    });
    if (!response.ok) throw new Error(`the model answered ${response.status}: ${await response.text()}`);

    const content = (await response.json()).choices[0].message.content;
    const answer = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1));
    const byId = new Map(answer.verdicts.map($_ => [Number($_.id), $_]));
    const labelledCount = answer.verdicts.filter($_ => $_.label).length;
    const seriousCount = answer.verdicts.filter($_ => !$_.label && $_.serious === true).length;
    console.log(`Saklighetsmåler: ${texts.length} items judged, ${labelledCount} labelled, ${seriousCount} serious.`);

    return texts.map((text, index) => {
        const verdict = byId.get(index + 1);
        if (!verdict) return null;
        const label = verdict.label ? String(verdict.label) : null;
        return {
            label,
            serious: label === null && verdict.serious === true,
            reason: verdict.reason ? String(verdict.reason) : null,
        };
    });
}
