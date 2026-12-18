// Sentence building (Stavba vět): data only. The game logic is in vety.js.
// A rule is one card side in the scheduler ("vety|<name>#r"); each time it comes up it gets a sentence and a noun at random,
// so you practise the case, not one phrase.

// Nouns: [English in a sentence, 1st case, 2nd (genitive), 4th (accusative), 6th (lokál), 7th (instrumentál), flags]
// flags: "se" = s becomes se before it (se sestrou). For v / ve, the sentence says which.
const NOUNS = {
 "banka":      ["the bank", "banka", "banky", "banku", "bance", "bankou"],
 "kino":       ["the cinema", "kino", "kina", "kino", "kině", "kinem"],
 "škola":      ["school", "škola", "školy", "školu", "škole", "školou", "se"],
 "divadlo":    ["the theatre", "divadlo", "divadla", "divadlo", "divadle", "divadlem"],
 "obchod":     ["the shop", "obchod", "obchodu", "obchod", "obchodě", "obchodem"],
 "park":       ["the park", "park", "parku", "park", "parku", "parkem"],
 "restaurace": ["the restaurant", "restaurace", "restaurace", "restauraci", "restauraci", "restaurací"],
 "kavárna":    ["the café", "kavárna", "kavárny", "kavárnu", "kavárně", "kavárnou"],
 "město":      ["the town", "město", "města", "město", "městě", "městem"],
 "Praha":      ["Prague", "Praha", "Prahy", "Prahu", "Praze", "Prahou"],
 "pošta":      ["the post office", "pošta", "pošty", "poštu", "poště", "poštou"],
 "nádraží":    ["the station", "nádraží", "nádraží", "nádraží", "nádraží", "nádražím"],
 "koncert":    ["the concert", "koncert", "koncertu", "koncert", "koncertě", "koncertem"],
 "oběd":       ["lunch", "oběd", "obědu", "oběd", "obědě", "obědem"],
 "lekce":      ["the lesson", "lekce", "lekce", "lekci", "lekci", "lekcí"],
 "stůl":       ["the table", "stůl", "stolu", "stůl", "stole", "stolem"],
 "most":       ["the bridge", "most", "mostu", "most", "mostě", "mostem"],
 "řeka":       ["the river", "řeka", "řeky", "řeku", "řece", "řekou"],
 "kostel":     ["the church", "kostel", "kostela", "kostel", "kostele", "kostelem"],
 "dům":        ["the house", "dům", "domu", "dům", "domě", "domem"],
 "hotel":      ["the hotel", "hotel", "hotelu", "hotel", "hotelu", "hotelem"],
 "socha":      ["the statue", "socha", "sochy", "sochu", "soše", "sochou", "se"],
 "auto":       ["the car", "auto", "auta", "auto", "autě", "autem"],
 "kamarád":    ["a friend (man)", "kamarád", "kamaráda", "kamaráda", "kamarádovi", "kamarádem"],
 "kamarádka":  ["a friend (woman)", "kamarádka", "kamarádky", "kamarádku", "kamarádce", "kamarádkou"],
 "sestra":     ["my sister", "sestra", "sestry", "sestru", "sestře", "sestrou", "se"],
 "bratr":      ["my brother", "bratr", "bratra", "bratra", "bratrovi", "bratrem"],
 "mléko":      ["milk", "mléko", "mléka", "mléko", "mléce", "mlékem"],
 "cukr":       ["sugar", "cukr", "cukru", "cukr", "cukru", "cukrem"],
 "šlehačka":   ["whipped cream", "šlehačka", "šlehačky", "šlehačku", "šlehačce", "šlehačkou"],
 "skořice":    ["cinnamon", "skořice", "skořice", "skořici", "skořici", "skořicí", "se"],
 "polévka":    ["a soup", "polévka", "polévky", "polévku", "polévce", "polévkou"],
 "káva":       ["a coffee", "káva", "kávy", "kávu", "kávě", "kávou"],
 "palačinka":  ["a pancake", "palačinka", "palačinky", "palačinku", "palačince", "palačinkou"]
};

// Plurals: [English, 1st case, 2nd (genitive), 7th (instrumentál)]
const PLURALS = {
 "slova":      ["words", "slova", "slov", "slovy"],
 "kombinace":  ["combinations", "kombinace", "kombinací", "kombinacemi"],
 "otázky":     ["questions", "otázky", "otázek", "otázkami"],
 "knihy":      ["books", "knihy", "knih", "knihami"],
 "jablka":     ["apples", "jablka", "jablek", "jablky"],
 "kamarádi":   ["friends", "kamarádi", "kamarádů", "kamarády"],
 "lidé":       ["people", "lidé", "lidí", "lidmi"]
};

// Rules: name (as the card is listed), what it practises, and its sentences.
// A sentence is [Czech, English, nouns]. In Czech, a slot is {gen}, {acc}, {loc}, {ins}, or {gen-pl}, {ins-pl} for plurals;
// in English, {} is the noun. Two slots take two different nouns (mezi … a …).
const RULES = [
 ["v + …", "v + lokál (6. pád) · kde?", [
   ["Jsem v {loc}.", "I'm in {}.", "banka kino divadlo obchod park restaurace kavárna Praha kostel dům hotel"],
   ["Bydlím ve {loc}.", "I live in {}.", "město"],
   ["Jsem ve {loc}.", "I'm at {}.", "škola"]]],
 ["na + …", "na + lokál (6. pád) · kde?", [
   ["Jsem na {loc}.", "I'm at {}.", "pošta nádraží koncert oběd lekce"],
   ["Kniha je na {loc}.", "The book is on {}.", "stůl"],
   ["Stojím na {loc}.", "I'm standing on {}.", "most"]]],
 ["o + …", "o + lokál (6. pád) · about", [
   ["Mluvíme o {loc}.", "We're talking about {}.", "škola kino divadlo Praha řeka most kostel koncert lekce kamarád kamarádka sestra bratr"]]],
 ["po + …", "po + lokál (6. pád) · after", [
   ["Po {loc} jdu domů.", "After {} I'm going home.", "oběd lekce koncert"]]],
 ["do + …", "do + 2. pád · kam?", [
   ["Jdu do {gen}.", "I'm going to {}.", "kino škola banka park obchod divadlo restaurace kavárna město kostel"],
   ["Jedu do {gen}.", "I'm going to {} (by vehicle).", "Praha"]]],
 ["Vidím …", "4. pád (akuzativ): vidět, hledat, dát si + 4. pád", [
   ["Vidím {acc}.", "I see {}.", "řeka most kostel socha park kamarád kamarádka bratr sestra"],
   ["Hledám {acc}.", "I'm looking for {}.", "banka pošta hotel obchod restaurace kavárna"],
   ["Dám si {acc}.", "I'll have {}.", "polévka káva palačinka"]]],
 ["nad + …", "nad + instrumentál (7. pád) · kde?", [
   ["Letadlo je nad {ins}.", "The plane is above {}.", "město řeka Praha park most"]]],
 ["pod + …", "pod + instrumentál (7. pád) · kde?", [
   ["Kočka je pod {ins}.", "The cat is under {}.", "stůl auto most"]]],
 ["před + …", "před + instrumentál (7. pád) · kde?", [
   ["Čekám před {ins}.", "I'm waiting in front of {}.", "banka kino škola divadlo pošta nádraží kostel dům hotel"]]],
 ["za + …", "za + instrumentál (7. pád) · kde?", [
   ["Park je za {ins}.", "The park is behind {}.", "kostel dům banka škola nádraží hotel"]]],
 ["mezi + …", "mezi + instrumentál (7. pád) · kde?", [
   ["Banka je mezi {ins} a {ins}.", "The bank is between {} and {}.", "pošta kino kostel park hotel kavárna"]]],
 ["s + …", "s + instrumentál (7. pád) · with", [
   ["Jdu do kina s {ins}.", "I'm going to the cinema with {}.", "kamarád kamarádka sestra bratr"],
   ["Dám si kávu s {ins}.", "I'll have coffee with {}.", "mléko cukr šlehačka skořice"]]],
 ["víc, mnoho + …", "víc, mnoho + 2. pád množného čísla (genitive plural)", [
   ["Chci víc {gen-pl}.", "I want more {}.", "slova kombinace otázky jablka knihy"],
   ["Mám mnoho {gen-pl}.", "I have a lot of {}.", "kamarádi knihy otázky"]]],
 ["s mnoha + …", "s mnoha + instrumentál množného čísla · after a preposition, mnoho → mnoha", [
   ["Mluvím s mnoha {ins-pl}.", "I talk with many {}.", "lidé kamarádi"],
   ["To je hra s mnoha {ins-pl}.", "It's a game with many {}.", "kombinace slova otázky"]]]
];
