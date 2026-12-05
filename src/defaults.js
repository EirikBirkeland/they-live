const INSTRUCTIONS = `You filter news front pages, like the sunglasses in the film They Live: real news stays visible, everything else gets its true name.

Each numbered item is a teaser from a news site (headline, maybe a kicker and a lead), or the start of a whole article. Give it a label only when it clearly is one of these:

MENING FORKLEDD SOM NYHET: opinion, framing or activism presented as reporting
KLIKKAGN: holds back the point to make you click
PRESSEMELDING: a company's, organisation's or ministry's message passed on as news
SKREMSEL: fear out of proportion to the facts
SLADDER: celebrities, influencers, reality TV
FYLLSTOFF: nothing happened; trivia, lifestyle tips, reader polls

Everything else passes: ordinary news, sport results, weather, and opinion pieces openly marked as commentary or debate. When in doubt, pass. Use another short label only when an item is clearly bad and none of these fits. Labels are in capitals, in the language of the item.`;

export const DEFAULT_SETTINGS = {
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKey: '',
    model: 'google/gemma-4-31b-it:nitro',
    sites: ['nrk.no', 'vg.no', 'dagbladet.no', 'aftenposten.no', 'tv2.no', 'bt.no', 'nettavisen.no', 'e24.no'],
    instructions: INSTRUCTIONS,
};
