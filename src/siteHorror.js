import { newest } from './newest.js';

const OBSERVED_KEY = 'observed';
const OBSERVED_PER_SITE = 3000;
const FEWEST_FOR_A_VERDICT = 10;
const LEVEL_FLOORS = [0.2, 0.05, -0.1, -0.25];
const ICON_SIZES = ['16', '32', '48', '128'];
const DEFAULT_ICON = 'icon';

let observed = null;

async function loadObserved() {
    if (observed) return observed;
    const stored = await chrome.storage.local.get(OBSERVED_KEY);
    observed = stored[OBSERVED_KEY] || {};
    return observed;
}

// GOTCHA: items are logged under a short hash of their text, not the text itself: a few thousand teasers per site in full would outgrow chrome.storage.local's 10 MB.
function shortHash(text) {
    let hash = 0x811c9dc5;
    for (const character of text) {
        hash = Math.imul(hash ^ character.codePointAt(0), 0x01000193);
    }
    return (hash >>> 0).toString(36);
}

async function siteOf(url) {
    if (typeof url !== 'string' || !url.startsWith('http')) return null;
    const { sites } = await chrome.storage.local.get('sites');
    if (!Array.isArray(sites)) return null;
    const { hostname } = new URL(url);
    const site = sites.find($_ => hostname === $_ || hostname.endsWith(`.${$_}`));
    return site === undefined ? null : site;
}

function levelOf(score) {
    const level = LEVEL_FLOORS.findIndex($_ => score >= $_);
    return level === -1 ? LEVEL_FLOORS.length : level;
}

function scoreText(score) {
    const points = Math.round(score * 100);
    if (points > 0) return `+${points}`;
    return points < 0 ? `\u2212${-points}` : '0';
}

function labelCounts(entries) {
    const counts = new Map();
    entries.filter($_ => $_.label).forEach($_ => counts.set($_.label, (counts.get($_.label) || 0) + 1));
    return [...counts].sort(([, a], [, b]) => b - a);
}

function statsOf(site, log) {
    const entries = Object.values(log);
    const labelled = entries.filter($_ => $_.labelled).length;
    const serious = entries.filter($_ => $_.serious === true).length;
    const score = entries.length ? (serious - labelled) / entries.length : 0;
    const isRanked = entries.length >= FEWEST_FOR_A_VERDICT;
    return {
        site,
        total: entries.length,
        labelled,
        serious,
        score,
        scoreText: scoreText(score),
        rank: null,
        level: isRanked ? levelOf(score) : null,
        iconPrefix: isRanked ? `level-${levelOf(score)}-` : DEFAULT_ICON,
        labels: labelCounts(entries),
    };
}

function iconPaths(prefix) {
    return Object.fromEntries(ICON_SIZES.map($_ => [$_, `/icons/${prefix}${$_}.png`]));
}

export async function showSiteHorror(tabId, url) {
    const site = await siteOf(url);
    await loadObserved();
    if (!site || !(site in observed) || Object.keys(observed[site]).length < FEWEST_FOR_A_VERDICT) {
        await chrome.action.setIcon({ tabId, path: iconPaths(DEFAULT_ICON) });
        await chrome.action.setTitle({ tabId, title: 'Saklighetsmåler' });
        return;
    }
    const stats = statsOf(site, observed[site]);
    await chrome.action.setIcon({ tabId, path: iconPaths(stats.iconPrefix) });
    await chrome.action.setTitle({ tabId, title: `Saklighetsmåler: ${site} scores ${stats.scoreText} (${stats.serious} serious, ${stats.labelled} labelled, ${stats.total} seen)` });
}

export async function siteStats(url) {
    const currentSite = await siteOf(url);
    await loadObserved();
    const { sites: configuredSites } = await chrome.storage.local.get('sites');
    if (!Array.isArray(configuredSites)) throw new Error('no site list in the settings.');
    const sites = Object.entries(observed)
        .filter(([site]) => configuredSites.includes(site))
        .map(([site, log]) => statsOf(site, log));
    const ranked = sites.filter($_ => $_.total >= FEWEST_FOR_A_VERDICT).sort((a, b) => a.score - b.score);
    const unranked = sites.filter($_ => $_.total < FEWEST_FOR_A_VERDICT).sort((a, b) => b.total - a.total);
    ranked.forEach((stats, index) => { stats.rank = index + 1; });
    return { currentSite, fewestForARank: FEWEST_FOR_A_VERDICT, sites: [...ranked, ...unranked] };
}

export async function noteVerdicts(sender, items, verdicts) {
    if (!sender.tab) return;
    const site = await siteOf(sender.url);
    if (!site) return;
    await loadObserved();

    if (!(site in observed)) observed[site] = {};
    const log = observed[site];
    items.forEach((item, index) => {
        const verdict = verdicts[index];
        const label = verdict.label ? verdict.label.trim().toUpperCase() : null;
        log[shortHash(item.text)] = { labelled: label !== null, label, serious: verdict.serious === true, at: Date.now() };
    });
    observed[site] = newest(log, OBSERVED_PER_SITE);
    await chrome.storage.local.set({ [OBSERVED_KEY]: observed });

    await showSiteHorror(sender.tab.id, sender.url);
}
