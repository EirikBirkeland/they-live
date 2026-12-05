const PANE_OPEN_KEY = 'paneOpen';
const PANE_REFRESH_AFTER_MS = 500;
const WORST_LEVEL = 4;
const LEVEL_VERDICTS = [
    ['Real news. Worth your time.'],
    ['Mostly news. Stay alert.'],
    ['Half news, half noise. Read with suspicion.'],
    ['You are being worked.', 'Don\'t make this your main news source.'],
    ['This website stinks of piss and shit.', 'You are being manipulated. Keep tabs on what matters somewhere else.'],
];
const FLIES = [
    { top: 8, left: 70, seconds: 2.6 },
    { top: 30, left: 250, seconds: 3.4 },
    { top: 110, left: 20, seconds: 2.9 },
    { top: 160, left: 200, seconds: 3.8 },
    { top: 240, left: 120, seconds: 2.4 },
    { top: 300, left: 270, seconds: 3.1 },
];
const PANE_STYLES = `
:host { all: initial; }
.pane {
    position: fixed; top: 120px; right: 0; z-index: 2147483000;
    display: flex; align-items: flex-start;
    font: 13px/1.35 system-ui, sans-serif; color: #111;
}
.tab {
    display: flex; flex-direction: column; align-items: center; gap: 6px;
    width: 44px; padding: 8px 0; box-sizing: border-box;
    background: #0b0b0b; color: #fff; border-radius: 10px 0 0 10px; cursor: pointer;
    box-shadow: -2px 2px 10px rgba(0, 0, 0, 0.35);
    font: 900 11px/1 "Helvetica Neue", Helvetica, Arial, sans-serif;
}
.tab img { width: 30px; height: 30px; }
.body {
    display: none; width: 310px; max-height: 72vh; overflow-x: hidden; overflow-y: auto; box-sizing: border-box;
    padding: 12px 14px 14px; background: #f4f4f4; border: 3px solid #0b0b0b; border-right: none;
    box-shadow: -4px 4px 16px rgba(0, 0, 0, 0.3);
}
.open .body { display: block; }
.title { font: 900 17px/1 "Helvetica Neue", Helvetica, Arial, sans-serif; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 12px; }
.site { display: flex; align-items: center; gap: 12px; }
.site img { width: 52px; height: 52px; flex: none; }
.site-name { font: 900 15px/1.1 "Helvetica Neue", Helvetica, Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.04em; }
.big { font: 900 26px/1 "Helvetica Neue", Helvetica, Arial, sans-serif; }
.heading { margin: 14px 0 5px; font: 900 11px/1 "Helvetica Neue", Helvetica, Arial, sans-serif; letter-spacing: 0.1em; text-transform: uppercase; color: #666; }
.row { display: flex; align-items: center; gap: 8px; padding: 2px 4px; margin: 0 -4px; }
.row img { width: 16px; height: 16px; flex: none; }
.grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.current { background: #0b0b0b; color: #fff; font-weight: 700; }
.muted { color: #777; }
.num { font-variant-numeric: tabular-nums; }
.rank { min-width: 24px; text-align: right; }
.disclaimer { margin-top: 16px; padding-top: 8px; border-top: 1px solid #ccc; font-size: 11px; line-height: 1.4; color: #666; }
.link { text-decoration: underline; cursor: pointer; }
.verdict {
    margin-top: 12px; padding: 9px 11px; background: #0b0b0b; color: #fff;
    font: 900 14px/1.2 "Helvetica Neue", Helvetica, Arial, sans-serif; text-transform: uppercase; letter-spacing: 0.03em;
}
.verdict-advice { margin-top: 5px; font: 600 12px/1.3 system-ui, sans-serif; text-transform: none; letter-spacing: normal; color: #ccc; }
.tab, .body { position: relative; }
.stinks .body {
    background:
        radial-gradient(circle at 85% 22%, rgba(120, 80, 20, 0.35) 0 18px, transparent 19px),
        radial-gradient(circle at 12% 78%, rgba(120, 80, 20, 0.28) 0 24px, transparent 25px),
        radial-gradient(circle at 60% 92%, rgba(200, 170, 40, 0.35) 0 30px, transparent 31px),
        #ebe3c4;
}
.stinks .verdict { background: #5c3d12; color: #f4dc5a; }
.stinks .verdict-advice { color: #f1e6c0; }
.fly { position: absolute; font-size: 15px; pointer-events: none; animation: buzz ease-in-out infinite alternate; }
.tab .fly { top: -8px; left: -6px; font-size: 13px; }
@keyframes buzz {
    0% { transform: translate(0, 0) rotate(0deg); }
    20% { transform: translate(22px, -12px) rotate(50deg); }
    40% { transform: translate(-8px, 16px) rotate(-35deg); }
    60% { transform: translate(26px, 10px) rotate(95deg); }
    80% { transform: translate(-14px, -6px) rotate(-60deg); }
    100% { transform: translate(6px, 20px) rotate(20deg); }
}
`;

let paneParts = null;
let paneRefreshTimer = null;

function paneElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function iconUrl(prefix, size) {
    return chrome.runtime.getURL(`icons/${prefix}${size}.png`);
}

function pageCounts() {
    const count = state => document.querySelectorAll(`[data-they-live="${state}"]`).length;
    return { labelled: count('labelled'), serious: count('serious'), passed: count('passed'), pending: count('pending') };
}

function siteSection(current) {
    const icon = paneElement('img');
    icon.src = iconUrl(current ? current.iconPrefix : 'icon', 48);
    const text = paneElement('div');
    text.append(paneElement('div', 'site-name', current ? current.site : location.hostname));
    if (current && current.rank !== null) {
        text.append(paneElement('div', 'big', current.scoreText));
        text.append(paneElement('div', 'muted', `${current.serious} serious · ${current.labelled} labelled · ${current.total} seen · rank ${current.rank}`));
    } else {
        text.append(paneElement('div', 'muted', current ? `${current.total} items seen, too few to rank yet` : 'Nothing judged here yet'));
    }
    const section = paneElement('div', 'site');
    section.append(icon, text);
    return section;
}

function fly(spot) {
    const element = paneElement('span', 'fly', '🪰');
    element.style.animationDuration = `${spot.seconds}s`;
    if (spot.top !== undefined) {
        element.style.top = `${spot.top}px`;
        element.style.left = `${spot.left}px`;
    }
    return element;
}

function verdictSection(current) {
    if (!current || current.level === null) return [];
    const [verdict, advice] = LEVEL_VERDICTS[current.level];
    const section = paneElement('div', 'verdict', verdict);
    if (advice) section.append(paneElement('div', 'verdict-advice', advice));
    return [section];
}

function pageSection() {
    const counts = pageCounts();
    const judged = counts.labelled + counts.serious + counts.passed;
    const pending = counts.pending ? ` · ${counts.pending} waiting` : '';
    return [
        paneElement('div', 'heading', 'This page'),
        paneElement('div', 'num', `${counts.serious} serious · ${counts.labelled} labelled · ${judged} judged${pending}`),
    ];
}

function labelSection(current) {
    if (!current || !current.labels.length) return [];
    const rows = current.labels.map(([label, count]) => {
        const row = paneElement('div', 'row');
        row.append(paneElement('span', 'grow', label), paneElement('span', 'num', String(count)));
        return row;
    });
    return [paneElement('div', 'heading', 'Labels on this site'), ...rows];
}

function rankingSection(stats) {
    const ranked = stats.sites.filter($_ => $_.rank !== null);
    const unranked = stats.sites.filter($_ => $_.rank === null);
    const rows = ranked.map($_ => {
        const row = paneElement('div', $_.site === stats.currentSite ? 'row current' : 'row');
        const icon = paneElement('img');
        icon.src = iconUrl($_.iconPrefix, 16);
        row.append(
            paneElement('span', 'num rank', `${$_.rank}.`),
            icon,
            paneElement('span', 'grow', $_.site),
            paneElement('span', 'num', $_.scoreText),
            paneElement('span', 'num muted', `(${$_.total})`),
        );
        return row;
    });
    const section = [paneElement('div', 'heading', 'Ranking, worst first'), ...rows];
    if (!ranked.length) section.push(paneElement('div', 'muted', `No site has ${stats.fewestForARank} judged items yet.`));
    if (unranked.length) {
        const waiting = unranked.map($_ => `${$_.site} (${$_.total})`).join(', ');
        section.push(paneElement('div', 'muted', `Too few to rank: ${waiting}`));
    }
    return section;
}

function disclaimer() {
    const promptLink = paneElement('span', 'link', 'edit the prompt');
    promptLink.addEventListener('click', () => chrome.runtime.sendMessage({ type: 'OPEN_OPTIONS' }));
    const section = paneElement('div', 'disclaimer');
    section.append(
        'The only political biases shamelessly included are opposition to woke extremism and mass immigration. Political sources are otherwise not judged. You can ',
        promptLink,
        ' if you want to remove the biases.',
    );
    return section;
}

async function drawPane() {
    if (!paneParts) return;
    let stats;
    try {
        stats = await chrome.runtime.sendMessage({ type: 'SITE_STATS' });
    } catch (error) {
        console.warn('Saklighetsmåler: could not get the site stats.', error);
        return;
    }
    if (!stats || stats.error) {
        console.warn(`Saklighetsmåler: no site stats: ${stats ? stats.error : 'no answer from the background worker'}`);
        return;
    }

    const current = stats.sites.find($_ => $_.site === stats.currentSite);
    const isRanked = current !== undefined && current.rank !== null;
    paneParts.tabIcon.src = iconUrl(current ? current.iconPrefix : 'icon', 48);
    paneParts.tabShare.textContent = isRanked ? current.scoreText : '–';

    const stinks = isRanked && current.level === WORST_LEVEL;
    paneParts.pane.classList.toggle('stinks', stinks);
    paneParts.tabFly.hidden = !stinks;
    paneParts.body.replaceChildren(
        paneElement('div', 'title', 'Saklighetsmåler'),
        siteSection(current),
        ...verdictSection(current),
        ...pageSection(),
        ...labelSection(current),
        ...rankingSection(stats),
        disclaimer(),
        ...(stinks ? FLIES.map(fly) : []),
    );
}

function refreshPane() {
    clearTimeout(paneRefreshTimer);
    paneRefreshTimer = setTimeout(drawPane, PANE_REFRESH_AFTER_MS);
}

async function mountPane() {
    const host = document.createElement('they-live-pane');
    const root = host.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(PANE_STYLES);
    root.adoptedStyleSheets = [sheet];

    const pane = paneElement('div', 'pane');
    const tab = paneElement('div', 'tab');
    const tabIcon = paneElement('img');
    const tabShare = paneElement('div', 'num');
    const tabFly = fly({ seconds: 1.8 });
    tabFly.hidden = true;
    tab.title = 'Saklighetsmåler: stats for this site';
    tab.append(tabIcon, tabShare, tabFly);
    const body = paneElement('div', 'body');
    pane.append(tab, body);
    root.append(pane);
    document.body.append(host);

    tab.addEventListener('click', () => {
        const isOpen = pane.classList.toggle('open');
        chrome.storage.local.set({ [PANE_OPEN_KEY]: isOpen });
        if (isOpen) drawPane();
    });
    const stored = await chrome.storage.local.get(PANE_OPEN_KEY);
    if (stored[PANE_OPEN_KEY] === true) pane.classList.add('open');

    paneParts = { pane, tabIcon, tabShare, tabFly, body };
    drawPane();
}
