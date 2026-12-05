export function newest(entries, limit) {
    const newestFirst = Object.entries(entries).sort(([, a], [, b]) => b.at - a.at);
    return Object.fromEntries(newestFirst.slice(0, limit));
}
