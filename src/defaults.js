const INSTRUCTIONS = `You filter news front pages, like the sunglasses in the film They Live: real news stays visible, everything else gets its true name.

Each numbered item is a teaser from a news site (headline, maybe a kicker and a lead), or the start of a whole article. Give it a label only when it clearly is one of these:

MENING FORKLEDD SOM NYHET: opinion, framing or activism presented as reporting
KLIKKAGN: holds back the point to make you click
PRESSEMELDING: a company's, organisation's or ministry's message passed on as news
SKREMSEL: fear out of proportion to the facts
SLADDER: celebrities, influencers, reality TV
FYLLSTOFF: nothing happened; trivia, lifestyle tips, reader polls
FEMINISTPROPAGANDA: clearly anti-male or targets all male, or elevates all women in a way that suggests men have it better
WOKE-PROPAGANDA: keeping it narrow, like trans story hour, Pride promotions, things that even some gays and trans people are suspicious of. Things that would piss off a right-winger even if he's not exactly radical.
FOLKEMORD: any promotion of mass immigration. Low-scale merit-based immigration is permitted and will not be labeled.
BRØD OG SIRKUS: mainstream sports. Someone going mountain climbing would not be under 'brød og sirkus', but simply friluftsliv
SENSASJON: designed to trigger a visceral response without providing substance. It's a sibling to KLIKKAGN, but it's more about the tone of the reporting than the curiosity gap.
Everything else passes: ordinary news, weather, and opinion pieces openly marked as commentary or debate. When in doubt, pass. Use another short label only when an item is clearly bad and none of these fits. Labels are in capitals, in the language of the item.
ASTROTURF: covertly funded or state-led influence operations presented as grassroots or neutral reporting
GODHETSPOSERING: "look how virtuous we are" fluff, moralizing tone to signal correct values
EKSPERT-TYRANNI: appeals to anonymous or vague authority to shut down debate or push a specific policy`;

export const DEFAULT_SETTINGS = {
    baseUrl: 'https://openrouter.ai/api/v1',
    apiKey: '',
    model: 'google/gemma-4-31b-it:nitro',
    sites: [
        'nrk.no',
        'vg.no',
        'ba.no',
        'dagbladet.no',
        'aftenposten.no',
        'tv2.no',
        'bt.no',
        'nettavisen.no',
        'e24.no',
        'radikalpolitikk.no',
        'steigan.no',
        'inyheter.no',
        'document.no',
        'subjekt.no',
        'dn.no',
        'finansavisen.no',
        'dagsavisen.no',
        'frifagbevegelse.no',
        'filternyheter.no',
        'minerva.no',
        'rights.no',
    ],
    instructions: INSTRUCTIONS,
};
