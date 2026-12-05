const BATCH_SIZE = 20;
const RESCAN_AFTER_MS = 800;
const TEASER_TEXT_LIMIT = 300;
const ARTICLE_TEXT_LIMIT = 2000;
const SHORTEST_TEASER = 20;
const STATE = 'data-they-live';
const HEADINGS = 'h1, h2, h3, h4';
const DIALOGS = 'dialog, [role="dialog"], [aria-modal="true"]';

function isTargetSite(sites) {
    return sites.some($_ => location.hostname === $_ || location.hostname.endsWith(`.${$_}`));
}

function cleanText(element, limit) {
    return element.innerText.replace(/\s+/g, ' ').trim().slice(0, limit);
}

function pageArticleOf() {
    const type = document.querySelector('meta[property="og:type"]');
    if (!type || type.content !== 'article') return null;
    const headline = document.querySelector('h1');
    if (!headline) return null;
    return headline.closest('article') || headline.closest('main');
}

function teaserOf(heading, pageArticle) {
    const link = heading.closest('a[href]') || heading.querySelector('a[href]');
    if (!link) return null;
    const article = heading.closest('article');
    const isOneTeaser = article && article !== pageArticle && article.querySelectorAll(HEADINGS).length === 1;
    return isOneTeaser ? article : link;
}

function newTeasers(pageArticle) {
    const teasers = new Set();
    document.querySelectorAll(HEADINGS).forEach(heading => {
        const teaser = teaserOf(heading, pageArticle);
        if (teaser && !teaser.hasAttribute(STATE)) teasers.add(teaser);
    });
    return [...teasers]
        .filter($_ => !$_.closest(DIALOGS))
        .filter($_ => cleanText($_, TEASER_TEXT_LIMIT).length >= SHORTEST_TEASER);
}

function cover(element, verdict, isArticle) {
    element.setAttribute(STATE, 'labelled');
    const style = getComputedStyle(element);
    if (style.position === 'static') element.classList.add('they-live-host');
    // GOTCHA: an inline host (NRK's <a> around block content) gives an absolute child only its last line fragment, so the cover spanned part of the card.
    if (style.display === 'inline') element.classList.add('they-live-block');

    const label = document.createElement('div');
    label.className = isArticle ? 'they-live-cover they-live-cover--article' : 'they-live-cover';
    label.textContent = verdict.label;
    if (verdict.reason) {
        const reason = document.createElement('div');
        reason.className = 'they-live-reason';
        reason.textContent = verdict.reason;
        label.append(reason);
    }
    element.append(label);
}

async function judgeElements(elements, limit, isArticle) {
    elements.forEach($_ => $_.setAttribute(STATE, 'pending'));
    const items = elements.map($_ => ({ text: cleanText($_, limit) }));

    let answer;
    try {
        answer = await chrome.runtime.sendMessage({ type: 'JUDGE', items });
    } catch (error) {
        answer = { error: error.message };
    }
    if (!answer || answer.error) {
        console.warn(`Saklighetsmåler: ${answer ? answer.error : 'no answer from the background worker'}`);
        elements.forEach($_ => $_.setAttribute(STATE, 'failed'));
        return;
    }

    answer.verdicts.forEach((verdict, index) => {
        if (verdict.label) cover(elements[index], verdict, isArticle);
        else elements[index].setAttribute(STATE, verdict.serious ? 'serious' : 'passed');
    });
    refreshPane();
}

function scan(pageArticle) {
    const teasers = newTeasers(pageArticle);
    for (let start = 0; start < teasers.length; start += BATCH_SIZE) {
        judgeElements(teasers.slice(start, start + BATCH_SIZE), TEASER_TEXT_LIMIT, false);
    }
}

async function start() {
    const { sites } = await chrome.storage.local.get('sites');
    if (!Array.isArray(sites) || !isTargetSite(sites)) return;

    mountPane();
    const pageArticle = pageArticleOf();
    if (pageArticle) judgeElements([pageArticle], ARTICLE_TEXT_LIMIT, true);
    scan(pageArticle);

    let rescanTimer = null;
    new MutationObserver(() => {
        clearTimeout(rescanTimer);
        rescanTimer = setTimeout(() => scan(pageArticle), RESCAN_AFTER_MS);
    }).observe(document.body, { childList: true, subtree: true });
}

start();
