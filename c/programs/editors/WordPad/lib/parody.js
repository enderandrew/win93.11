/* WordPad 93's comedy department */

export const pick = (list) => list[Math.floor(Math.random() * list.length)]

// Keep the capitalization of the word being replaced
export function matchCase(original, replacement) {
  if (original === original.toUpperCase() && original.length > 1) return replacement.toUpperCase()
  if (original[0] === original[0].toUpperCase()) return replacement[0].toUpperCase() + replacement.slice(1)
  return replacement
}

export function replaceWords(text, table) {
  const keys = Object.keys(table).sort((a, b) => b.length - a.length)
  const re = new RegExp(`\\b(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&")).join("|")})\\b`, "gi")
  return text.replace(re, (word) => {
    const key = keys.find((k) => k.toLowerCase() === word.toLowerCase())
    return matchCase(word, table[key])
  })
}

/* Auto-Correct to 1998 */
export const Y1998 = {
  "the internet": "the Information Superhighway",
  internet: "Information Superhighway",
  website: "home page",
  websites: "home pages",
  email: "electronic mail",
  emails: "electronic mails",
  online: "on-line",
  smartphone: "PalmPilot",
  smartphones: "PalmPilots",
  iphone: "Nokia 5110",
  phone: "car phone",
  wifi: "56k modem",
  "wi-fi": "dial-up",
  google: "AltaVista",
  googled: "asked Jeeves",
  googling: "asking Jeeves",
  app: "program",
  apps: "programs",
  "social media": "the guestbook",
  facebook: "GeoCities",
  instagram: "the photo album",
  twitter: "the AOL chat room",
  tweet: "ICQ message",
  tiktok: "America's Funniest Home Videos",
  youtube: "RealPlayer",
  netflix: "Blockbuster",
  streaming: "taping off the TV",
  spotify: "Napster",
  podcast: "talk radio show",
  podcasts: "talk radio shows",
  selfie: "disposable camera photo",
  selfies: "disposable camera photos",
  texting: "paging",
  texted: "paged",
  emoji: "emoticon",
  emojis: "emoticons",
  ai: "Clippy-class assistant",
  "artificial intelligence": "Deep Blue",
  chatbot: "SmarterChild",
  laptop: "luggable",
  tablet: "Etch A Sketch",
  usb: "floppy",
  "usb stick": "Zip disk",
  cloud: "Zip disk",
  bitcoin: "Beanie Babies",
  crypto: "Beanie Babies",
  nft: "Pog",
  nfts: "Pogs",
  influencer: "webmaster",
  influencers: "webmasters",
  blog: "web log",
  meme: "chain letter",
  memes: "chain letters",
  zoom: "conference call",
  uber: "a taxi",
  gps: "a road atlas",
  "smart tv": "TV/VCR combo",
  vr: "Virtual Boy",
  "video call": "long-distance call (after 7pm)",
  password: "password (written on a sticky note)",
  hashtag: "pound sign",
  wikipedia: "Encarta 98",
  amazon: "Amazon.com (books only)",
}

/* Pompous Thesaurus */
export const THESAURUS = {
  good: "salubrious",
  great: "magnanimous",
  bad: "execrable",
  big: "gargantuan",
  small: "diminutive",
  little: "Lilliputian",
  said: "pontificated",
  say: "pontificate",
  use: "utilize",
  uses: "utilizes",
  help: "facilitate",
  think: "cogitate",
  very: "exceedingly",
  really: "veritably",
  happy: "felicitous",
  sad: "lugubrious",
  angry: "apoplectic",
  fast: "expeditious",
  quick: "expeditious",
  slow: "lethargic",
  smart: "perspicacious",
  eat: "masticate",
  ate: "masticated",
  walk: "perambulate",
  walked: "perambulated",
  talk: "confabulate",
  start: "commence",
  begin: "commence",
  end: "culminate",
  get: "procure",
  got: "procured",
  show: "elucidate",
  nice: "agreeable to a commendable degree",
  cat: "feline companion",
  cats: "feline companions",
  dog: "canine associate",
  dogs: "canine associates",
  computer: "electronic computational apparatus",
  car: "personal horseless carriage",
  house: "domicile",
  food: "comestibles",
  money: "pecuniary resources",
  job: "vocation",
  work: "toil",
  friend: "confidant",
  friends: "confidants",
  tired: "enervated",
  funny: "risible",
  old: "antediluvian",
  new: "newfangled",
  weird: "outré",
  cool: "efficacious",
  ok: "satisfactory",
  okay: "satisfactory",
  yes: "in the affirmative",
  no: "in the negative",
  thanks: "my most profuse gratitude",
  hi: "salutations",
  hello: "salutations",
  bye: "fare thee well",
}

/* Pad Word Count: for the essay that's due in an hour */
export const WORDY = {
  because: "due to the fact that",
  now: "at this point in time",
  if: "in the event that",
  often: "on a not-infrequent basis",
  use: "make use of",
  very: "very, very, extremely",
  really: "really and truly, in all honesty,",
  think: "think, after much deliberation,",
  big: "large in size",
  about: "in regard to the matter of",
  but: "but, on the other hand,",
  is: "is, in fact,",
  soon: "in the not-too-distant future",
  many: "a not-insignificant number of",
  also: "additionally, and furthermore,",
  important: "of paramount and utmost importance",
}

export const FILLER = [
  "It is important to note that",
  "In today's fast-paced world,",
  "As we can clearly see,",
  "Webster's Dictionary defines this as something, and",
  "Needless to say (though I will say it anyway),",
  "At the end of the day,",
  "In the final analysis,",
  "It goes without saying that",
  "Since the dawn of time,",
  "For all intents and purposes,",
  "Throughout the course of human history,",
  "When all is said and done,",
]

/* Tacky the Thumbtack, your writing assistant */
export const TACKY_TRIGGERS = [
  {
    re: /\bdear\s+[^,.!?]{1,40},$/i,
    say: "It looks like you're writing a letter.\n\nWould you like help?",
    template: "letter",
  },
  {
    re: /\bto whom it may concern\W*$/i,
    say: "It looks like you're writing a very formal letter to nobody in particular.\n\nWould you like help?",
    template: "letter",
  },
  {
    re: /\bonce upon a time\W*$/i,
    say: "It looks like you're writing a novel.\n\nWould you like me to skip to the end?",
    template: "novel",
  },
  {
    re: /\bi quit\W*$/i,
    say: "It looks like you're writing a resignation letter.\n\nWould you like me to make it 400% more dramatic?",
    template: "resign",
  },
  {
    re: /\bdear diary\W*$/i,
    say: "It looks like you're writing a diary.\n\nDon't worry, I won't read it. (I have already read it.)",
    template: null,
  },
  {
    re: /\b(recipe|ingredients)\W*$/i,
    say: "It looks like you're writing a recipe.\n\nWould you like me to add a 3,000-word life story above it?",
    template: "recipe",
  },
]

export const TACKY_TIPS = [
  "Tip: You can make text bigger by making it bigger.",
  "Tip: Press Ctrl+S to save. Press it again. One more time, just to be sure.",
  "Tip: Documents are 40% more persuasive in Comic Sans MS. (Source: me.)",
  "Tip: WordArt is appropriate for every occasion, including legal documents.",
  "Tip: If you're stuck, try typing more words. That's what writing is.",
  "Tip: Format → Format 93 → Pad Word Count turns 500 words into 5,000. Your teacher will never notice.",
  "Tip: I'm a thumbtack. I hold things up. Mostly your work.",
  "Tip: Nobody has ever read the whole terms and conditions. Not even the lawyers.",
]

export const TEMPLATES = {
  letter: `<p>Dear Sir or Madam,</p><p>I am writing to you via the Information Superhighway regarding <b>[subject of your letter]</b>. I trust this electronic mail finds you well, and that your fax machine is in good working order.</p><p>As per my previous letter, which I have attached, printed, faxed and also mailed, I would like to synergize our core competencies going forward.</p><p>Please reply at your earliest convenience by fax, pager, or carrier pigeon, whichever is fastest.</p><p>Sincerely,</p><p><br></p><p>[Your Name]<br>[Your AOL Screen Name]<br>[Your Pager Number]</p>`,
  novel: `<p>Once upon a time, there was a story. It had a beginning, a middle, and</p><p style="text-align:center"><b>THE END</b></p><p style="text-align:center"><i>(Tacky saved you about 80,000 words. You're welcome.)</i></p>`,
  resign: `<p style="text-align:center"><span style="font-size:20pt"><b>I QUIT.</b></span></p><p>Effective immediately, I am leaving to pursue my true passion: not being here.</p><p>I would like to thank the stapler, the coffee machine, and the one coworker who refilled the printer. The rest of you know what you did.</p><p>Please forward my final paycheck, my parking spot, and my dignity to my home address.</p><p>Yours dramatically,</p><p>[Your Name]<br><i>(walking away from an explosion, not looking back)</i></p>`,
  recipe: `<p>My grandmother's kitchen always smelled of cinnamon and floppy disks. It was 1993, and the dial-up modem sang its song as she told me, "The secret ingredient is patience." I didn't understand it then. I'm not sure I understand it now. Anyway, the recipe is below, after nine more paragraphs about a trip to Tuscany.</p><p><b>Ingredients</b></p><ul><li>Love</li><li>Patience</li><li>One (1) cookie</li></ul>`,
}

export const OBJECTS = [
  ["Bitmap Image", "Bitmap Image could not be inserted. Too many bits, not enough map."],
  ["Media Clip", "Media Clip requires RealPlayer G2, RealPlayer 7, RealJukebox, and 14 toolbars. Install now?"],
  ["Microsoft Equation 3.0", "Equation inserted: 2 + 2 = 5.\n\nEquation Editor is not responsible for incorrect math."],
  ["Excel Worksheet", "Excel Worksheet could not be inserted.\n\nThe server application, source file, or item cannot be found, or returned an unknown error. You may need to reinstall the server application. Or the universe."],
  ["Paintbrush Picture", "Opening Paintbrush… Paintbrush has been renamed Paint. Paint has been renamed Paint 3D. Paint 3D has been renamed Paint. Please try again in 1998."],
  ["Package", "Package is out for delivery. Expected delivery: between 8 a.m. and the heat death of the universe."],
  ["Video Clip", "Buffering… 2%\n\nEstimated time remaining on your 28.8k modem: 3 days, 4 hours."],
  ["Wave Sound", "🌊 *wave sound* 🌊\n\nThat's the sound. It has been inserted into your heart."],
  ["A Sandwich", "Your CD-ROM drive has opened. Please place the sandwich in the cup holder."],
]

export const SPELLING = [
  (w) => `1 spelling error found:\n\n"${w}"\n\nSuggestions:\n• ${w}e\n• ${w.split("").reverse().join("")}\n• Covfefe`,
  (w) => `"${w}" is not in the dictionary.\n\nWould you like to add it?\n\n(Nobody has ever added a word to the dictionary on purpose.)`,
  (w) => `Grammar: "${w}" is passive-aggressive. Consider rephrasing as "${w}!!!" to sound more sincere.`,
  (w) => `Spelling and grammar check complete.\n\nAll words are spelled correctly, except "${w}", which is spelled correctly but looks wrong if you stare at it.`,
  (w) => `Readability statistics:\n\nFlesch Reading Ease: 93\nPassive sentences: 1998%\nWords that sound made up: "${w}"`,
]

export const PRINT_ERRORS = [
  "PC LOAD LETTER\n\nWhat the &#@! does that mean?",
  "There was an error printing to LPT1:\n\nThe printer is on fire. Click Retry to try again.",
  "Printing page 1 of 1…\nPrinting page 1 of 1…\nPrinting page 1 of 1…\n\nThe printer has decided to print page 1 forever. It is very proud of page 1.",
  "Out of Cyan.\n\nYou are printing a black-and-white document. The printer still needs Cyan. Do not ask why.",
  "Printer is offline.\n\nPrinter is also not on Facebook, Twitter or LinkedIn. Printer is a very private person.",
]
