export const leaders = [
  {
    id: "pretender", name: "The Pretender", title: "Disgraced heir",
    symbol: "♛", description: "A royal relation with a borrowed title, a stolen signet and an impressive talent for sounding important.",
    stats: { hp: 34, attack: 5, cunning: 7, courage: 5 },
    ability: "Royal Decree", abilityText: "The first Scheme card each battle costs 0 energy.",
    startingCards: ["royal_decree", "cheap_shot", "rally"]
  },
  {
    id: "scrapper", name: "The Scrapper", title: "Warren bruiser",
    symbol: "⚒", description: "Raised on bad soup and worse decisions. Knows three ways to break a nose and none of them are polite.",
    stats: { hp: 42, attack: 7, cunning: 4, courage: 8 },
    ability: "Dirty Fighting", abilityText: "The first attack each battle deals 3 additional damage.",
    startingCards: ["cheap_shot", "pack_mentality", "brace"]
  },
  {
    id: "tinkerer", name: "The Tinkerer", title: "Unlicensed genius",
    symbol: "⚗", description: "Builds ingenious devices from scrap, string and things best left unidentified.",
    stats: { hp: 32, attack: 5, cunning: 9, courage: 4 },
    ability: "Improvised Contraption", abilityText: "Starts each battle with one extra energy.",
    startingCards: ["contraption", "cheap_shot", "brace"]
  }
];

export const recruits = [
  { id:"guardian", name:"Guardian", title:"Shield bearer", symbol:"⛨", hp:36, attack:5, courage:8, cunning:3, greed:2, loyalty:80, trait:"Stalwart", description:"A shield between the gang and the hungry dark.", special:"High health makes the Guardian a sturdy companion." },
  { id:"nibs", name:"Nibs", title:"Pickpocket", symbol:"♧", hp:25, attack:5, courage:3, cunning:8, greed:9, loyalty:55, trait:"Light-fingered", description:"Can find extra scrap after a victory. Claims this is a family tradition.", special:"After winning, find 2 extra scrap." },
  { id:"grub", name:"Grub", title:"The Butcher", symbol:"⚔", hp:38, attack:8, courage:9, cunning:2, greed:4, loyalty:60, trait:"Hot-headed", description:"A broad-shouldered problem-solver. His solutions tend to involve the floor.", special:"Deals +2 damage while below half health." },
  { id:"mould", name:"Father Mould", title:"Moss priest", symbol:"☼", hp:29, attack:4, courage:6, cunning:6, greed:2, loyalty:75, trait:"Devoted", description:"Offers spiritual guidance, questionable mushrooms and unsolicited funeral rites.", special:"Once per battle, restore 5 health to an ally." },
  { id:"squeak", name:"Madam Squeak", title:"Alchemist", symbol:"⚗", hp:27, attack:5, courage:4, cunning:9, greed:7, loyalty:45, trait:"Ambitious", description:"Has bottled a scream. It is unclear whose scream. She will not say.", special:"Starts battles with one extra energy." }
];

export const cards = {
  cheap_shot: { id:"cheap_shot", name:"Vicious Strike", type:"Attack", cost:1, text:"Deal 8 damage to an enemy.", effect:"damage", value:8, target:"enemy" , art:"vicious_strike.png"},
  pack_mentality: { id:"pack_mentality", name:"Pack Mentality", type:"Order", cost:2, text:"All living allies gain 3 attack this turn.", effect:"buff_all", value:3, target:"none" , art:"pack_mentality.png"},
  brace: { id:"brace", name:"Brace Yourselves", type:"Defence", cost:1, text:"Give one ally 7 block.", effect:"block", value:7, target:"ally" , art:"brace_yourselves.png"},
  rally: { id:"rally", name:"A Proper Rousing", type:"Order", cost:1, text:"Restore 4 health to one ally.", effect:"heal", value:4, target:"ally" , art:"a_proper_rousing.png"},
  royal_decree: { id:"royal_decree", name:"Royal Decree", type:"Scheme", cost:1, text:"Deal 5 damage and draw a card.", effect:"decree", value:5, target:"enemy" , art:"royal_decree.png"},
  contraption: { id:"contraption", name:"Unstable Contraption", type:"Trick", cost:1, text:"Deal 6 damage to a random enemy.", effect:"random_damage", value:6, target:"none" , art:"unstable_contraption.png"},
  dirty_trick: { id:"dirty_trick", name:"Dirty Trick", type:"Trick", cost:1, text:"Deal 4 damage and weaken an enemy.", effect:"weaken", value:4, target:"enemy" , art:"dirty_trick.png"},
  last_crumb: { id:"last_crumb", name:"Last Crumb", type:"Scheme", cost:2, text:"Restore 6 health to one ally.", effect:"crumb", value:6, target:"ally" , art:"last_crumb.png"},
  tunnel_rush: { id:"tunnel_rush", name:"Tunnel Rush", type:"Attack", cost:3, text:"Deal 5 damage to every enemy.", effect:"sweep", value:5, target:"none" , art:"tunnel_rush.png"},
  smoke_and_mirrors: { id:"smoke_and_mirrors", name:"Smoke & Mirrors", type:"Trick", cost:3, text:"Give every ally 4 block and draw a card.", effect:"smoke", value:4, target:"none" , art:"smoke_and_mirrors.png"},
  rat_king_gambit: { id:"rat_king_gambit", name:"Rat King's Gambit", type:"Scheme", cost:0, text:"Draw 2 cards. Your leader loses 2 health.", effect:"gambit", value:2, target:"none" , art:"rat_kings_gambit.png"},
  plague_bite: { id:"plague_bite", name:"Rot & Plague", type:"Attack", cost:1, text:"Deal 4 damage. Target suffers 3 rot damage next turn.", effect:"plague", value:4, target:"enemy" , art:"rot_and_plague.png"},
  marked_for_dinner: { id:"marked_for_dinner", name:"Marked for Dinner", type:"Trick", cost:0, text:"Mark an enemy. The next hit deals 5 extra damage.", effect:"mark", value:5, target:"enemy" , art:"marked_for_dinner.png"},
  desperate_scramble: { id:"desperate_scramble", name:"Desperate Scramble", type:"Defence", cost:1, text:"Give an ally 5 block. Draw a card if below half health.", effect:"scramble", value:5, target:"ally" , art:"desperate_scramble.png"}
};

export const enemies = [
  { id:"toll_thug", name:"Toll Thug", title:"Petty official", symbol:"♟", hp:35, maxHp:35, attack:4, intent:"attack", description:"Collects tolls. Prefers exact change and screams." },
  { id:"crossbow_weasel", name:"Crossbow Weasel", title:"Tunnel marksman", symbol:"⌁", hp:25, maxHp:25, attack:3, intent:"attack", description:"Has never hit the correct target. Remains confident." },
  { id:"tollkeeper", name:"The Tollkeeper", title:"Warrens enforcer", symbol:"♜", hp:70, maxHp:70, attack:6, intent:"attack", description:"The law is the law. The law is also hungry." }
];


// Individual card motifs and flavour lines for the illustrated storybook deck.
export const cardVisuals = {
  cheap_shot: { sigil:"✦", epithet:"A knife in the dark", flavour:"Never fight fair. Fair fights are for people with all their teeth.", rarity:"Common" },
  pack_mentality: { sigil:"♜", epithet:"Strength in numbers", flavour:"One rat is a nuisance. Six rats are a political movement.", rarity:"Uncommon" },
  brace: { sigil:"⛨", epithet:"Hold the line", flavour:"A shield made from a saucepan is still a shield.", rarity:"Common" },
  rally: { sigil:"⚑", epithet:"A stirring speech", flavour:"For the warren! For the cheese! For absolutely no sensible reason!", rarity:"Common" },
  royal_decree: { sigil:"♛", epithet:"By questionable authority", flavour:"The crown is fake. The confidence is real.", rarity:"Rare" },
  contraption: { sigil:"⚙", epithet:"Do not shake", flavour:"It has only exploded twice. Today.", rarity:"Uncommon" },
  dirty_trick: { sigil:"☠", epithet:"No witnesses", flavour:"A little poison makes every argument shorter.", rarity:"Common" },
  last_crumb: { sigil:"✧", epithet:"A precious morsel", flavour:"The last crumb is never shared willingly.", rarity:"Common" },
  tunnel_rush: { sigil:"➶", epithet:"A tide of teeth", flavour:"The tunnel is narrow. The consequences are wide.", rarity:"Rare" },
  smoke_and_mirrors: { sigil:"☁", epithet:"Now you see us", flavour:"A good escape plan begins with making everyone cough.", rarity:"Uncommon" },
  rat_king_gambit: { sigil:"♜", epithet:"Blood for opportunity", flavour:"A ruler must be willing to bleed. Preferably someone else.", rarity:"Rare" },
  plague_bite: { sigil:"☣", epithet:"A lingering problem", flavour:"The bite is small. The regret is not.", rarity:"Uncommon" },
  marked_for_dinner: { sigil:"◎", epithet:"The chosen morsel", flavour:"Everybody gets a turn. You just picked whose.", rarity:"Uncommon" },
  desperate_scramble: { sigil:"⚒", epithet:"Survive first", flavour:"Dignity is lighter than armour. Leave it behind.", rarity:"Common" }
};
