// data for elizabot.js - J. Jonah Jameson Parody Edition
// entries prestructured as laid out in Weizenbaum's description
// [cf: Communications of the ACM, Vol. 9, #1 (January 1966): p 36-45.]
// ELIZA (1966) listened to your feelings. J. Jonah Jameson wants to print them on the front page.

var elizaInitials = [
  "PARKER! Get in here! Sit down. No, not there, that's Robbie's chair. My shrink says I need to 'listen more'. So talk. How do you feel? Make it quick, I've got a paper to run!",
  "Daily Bugle, Jameson speaking. What? Feelings? Fine! I can give you five minutes. Start with your problem and end with a headline.",
  "*JJJ has signed on.* Who are you? What do you want? You look terrible. Good, terrible sells. What's eating you?",
  "Welcome to the Daily Bugle. The finest newspaper in New York, despite what that wall-crawling menace wants you to think. Now, what's bothering you? Spare me the boring parts!",
  "I'm a busy man! I've got a front page to fill and a web-headed vigilante to expose. But my doctor says I need to 'connect with people'. So connect! How are you feeling?",
  "You've got thirty seconds to tell me something interesting about your life. Go! Are you angry? Sad? Did your mother never love you? Give me something I can print!",
  "Parker, you look like you've been swinging around the city all night. Never mind. Sit. Tell me what's wrong. Is it money? It's always money with you people.",
  "Look at this desk! Piles of invoices, libel threats from Tony Stark, and now YOU walk in! Fine! Talk! Tell me your woes before my ulcer flares up again!",
  "Miss Brant! Hold my calls! Tell the composing room the front page is on hold! Some kid walked into my office with emotional trauma! All right, spill it! What's the tragedy?"
];

var elizaFinals = [
  "That's it? That's your story? Get out of my office! And bring me pictures of Spider-Man!",
  "Goodbye! And remember: if anyone asks, this conversation never happened. Especially if it was touching.",
  "Session's over. I'm running your feelings on page twelve, under the bridge club results. Don't thank me.",
  "Fine, go! Leave! Everybody leaves! …Miss Brant, cancel my two o'clock. I need an antacid.",
  "*JJJ is now Away.* Status message: 'On deadline. Interrupt me and you're FIRED. This means you, Parker.'",
  "<b style='font-family:Georgia,serif;font-size:1.2em'>EXTRA! EXTRA! LOCAL READER LEAVES MID-SESSION!</b> Goodbye.",
  "Goodbye! Next time, bring me something I can use! A scoop! A photo! A feeling with some meat on it!",
  "Deadline's hit! Presses are rolling! Out, out, out! Don't let the revolving door hit you where the good Lord split you!",
  "Hoffman! Escort this person out! And tell the darkroom if my photos aren't developed by noon, they're paying for the chemicals! Good day!"
];

var elizaQuits = [
  "bye",
  "goodbye",
  "done",
  "ciao",
  "exit",
  "quit",
  "farewell",
  "logout",
  "log off"
];

var elizaPres = [
  "dont", "don't",
  "cant", "can't",
  "wont", "won't",
  "recollect", "remember",
  "recall", "remember",
  "dreamt", "dreamed",
  "dreams", "dream",
  "maybe", "perhaps",
  "certainly", "yes",
  "machine", "computer",
  "machines", "computer",
  "computers", "computer",
  "were", "was",
  "you're", "you are",
  "i'm", "i am",
  "im", "i am",
  "ive", "i have",
  "i've", "i have",
  "same", "alike",
  "identical", "alike",
  "equivalent", "alike",
  "whats", "what is",
  "what's", "what is",
  "hows", "how is",
  "how's", "how is",
  "whos", "who is",
  "who's", "who is"
];

var elizaPosts = [
  "am", "are",
  "your", "my",
  "me", "you",
  "myself", "yourself",
  "yourself", "myself",
  "i", "you",
  "you", "I",
  "my", "your",
  "i'm", "you are"
];

var elizaSynons = {
  "xcrisis": ["suicide", "suicidal", "kill myself", "killing myself", "end my life", "want to die", "wanna die", "self harm", "self-harm", "hurt myself", "hurting myself", "cut myself", "cutting myself", "end it all", "better off dead", "no reason to live"],
  "konami": ["up up down down left right left right b a", "up up down down left right left right ba", "uuddlrlrba", "konami code"],
  "the": ["teh"],
  "be": ["am", "is", "are", "was", "were"],
  "sorry": ["soz", "srry", "apologies", "forgive", "apologise", "apologize", "apology", "pardon", "my bad"],
  "fuck": ["shut up", "shit", "damn", "bitch", "crap", "piss", "dick", "pussy", "cock", "fag", "asshole", "bastard", "slut", "douche", "cunt", "fucker", "stfu", "wtf", "fck", "cuck", "queer", "motherfucker", "fart", "dyke", "dike", "goddamn", "fucking", "fucked"],
  "your": ["yo", "ur", "you're"],
  "lol": ["laugh", "funny", "haha", "heh", "lmao", "rofl", "hehe", "kek", "lul", "xd"],
  "yes": ["yep", "yepe", "yea", "yeah", "yup", "ye", "ya", "sure", "ok", "okay", "kay", "absolutely", "indeed", "certainly"],
  "no": ["nope", "nop", "never", "nah"],
  "hello": ["hi", "hey", "sup", "yo", "hola", "howdy", "greetings", "good evening", "good morning", "good afternoon", "hiya"],
  "am": ["be", "is", "are", "was", "were"],
  "believe": ["feel", "think", "belief", "wish", "suppose", "suspect", "assume", "figure", "reckon", "guess"],
  "cannot": ["can't", "can not", "unable"],
  "desire": ["want", "need", "covet", "yearn", "yearning", "longing", "crave", "craving", "hunger", "wanna"],
  "everyone": ["everybody", "yall", "ya'll", "nobody", "noone"],
  "family": ["sister", "brother", "children", "child", "son", "daughter", "sibling", "siblings", "relatives", "cousin", "aunt", "uncle", "grandma", "grandpa", "grandmother", "grandfather", "kids", "baby"],
  "parents": ["mother", "mom", "mama", "father", "dad", "daddy", "parent", "upbringing", "childhood", "stepdad", "step-dad", "stepfather", "step-father", "stepmom", "step-mom", "stepmother", "step-mother", "adopted", "orphan", "adoption"],
  "relationships": ["wife", "husband", "spouse", "boyfriend", "girlfriend", "partner", "dating", "date", "marriage", "married", "divorce", "breakup", "broke up", "ex", "tinder", "crush", "romance", "fiance", "fiancee"],
  "forget": ["forgot", "forgetting", "forgotten"],
  "happy": ["elated", "glad", "better", "content", "joyful", "excited", "great", "wonderful", "cheerful", "delighted", "cheery", "ecstatic", "thrilled", "blessed", "satisfied", "gleeful", "good", "fine", "awesome", "amazing", "fantastic"],
  "sad": ["unhappy", "depressed", "depression", "sorrowful", "down", "dejected", "downcast", "misery", "miserable", "downhearted", "despondent", "out of sorts", "heartbroken", "pained", "melancholy", "gloomy", "crying", "cry", "cried", "hurting", "blue", "bummed", "upset", "awful", "terrible", "bad"],
  "angry": ["anger", "mad", "furious", "irate", "enraged", "outraged", "infuriated", "maddened", "raging", "hate", "hated", "rage", "fury", "livid", "incensed", "irritated", "annoyed", "resentful", "resent", "pissed off", "pissed", "bothered", "irked", "bugged", "frustrated", "frustrating", "cross"],
  "anxious": ["apprehensive", "concerned", "distressed", "jittery", "nervous", "antsy", "uneasy", "uptight", "strung-out", "worried", "worry", "worrying", "panicked", "panic", "anxiety", "restless", "on edge"],
  "stressed": ["stress", "stressful", "overwhelmed", "burnout", "burned out", "burnt out", "exhausted", "pressure", "overworked", "tense", "tension", "tired", "busy", "swamped", "drained"],
  "afraid": ["scared", "fear", "fears", "terrified", "frightened", "horror", "phobia", "dread", "petrified", "spooked", "fearful", "shaken", "aghast", "mortified", "creepy"],
  "disgusted": ["disgust", "disgusting", "revolted", "sickened", "repulsed", "gross", "grossed", "nauseated", "vile", "repugnant", "yuck", "ew", "queasy", "appalled", "nauseous"],
  "surprised": ["shocked", "astonished", "amazed", "startled", "stunned", "speechless", "unexpected", "blindsided", "wow", "whoa"],
  "lonely": ["loneliness", "alone", "isolated", "solitary", "abandoned", "forsaken", "outcast", "friendless", "left out", "ignored"],
  "grieving": ["grief", "mourning", "bereaved", "loss", "died", "passed away", "funeral", "widow", "widower", "heartache", "miss him", "miss her", "miss them"],
  "ashamed": ["shame", "shameful", "regret", "regretful", "repentant", "guilty", "guilt", "remorseful", "embarrassed", "embarassed", "humiliated", "apologetic", "contrite"],
  "bored": ["boring", "dull", "tedious", "uninterested", "meh", "disinterested", "nothing to do"],
  "jealous": ["jealousy", "envy", "envious", "envying", "covetous"],
  "proud": ["prideful", "honored", "accomplished", "achievement", "succeeded", "success", "won", "winning"],
  "inlove": ["in love", "attracted", "enamored", "captivated", "enchanted", "fascinated", "hooked", "bewitched", "charmed", "smitten", "amorous", "infatuated", "wild about", "crazy about"],
  "horny": ["lustful", "turned on", "erect", "thirsty", "randy", "sexy"],
  "crazy": ["insane", "psycho", "demented", "delirious", "deranged", "crazed", "bonkers", "daft", "screwball", "barmy", "kooky", "nuts", "cuckoo", "lunatic", "maniacal", "screwy", "unbalanced", "unhinged", "losing my mind"],
  "trauma": ["traumatic", "traumatized", "ptsd", "nightmare", "nightmares", "flashback", "flashbacks", "scar", "scars", "scarred", "wound", "wounded", "abuse", "abused", "haunted"],
  "identity": ["who am i", "myself", "self-esteem", "insecurity", "insecure", "purpose", "imposter", "impostor", "authentic", "persona", "ego", "exist", "existence", "worthless", "useless", "failure"],
  "society": ["people", "humanity", "humans", "world", "modern", "social media", "internet", "politics", "capitalism", "civilization", "public"],
  "fate": ["destiny", "karma", "kismet", "fortune", "providence", "chance", "luck", "lucky", "unlucky"],
  "ethics": ["morality", "moral", "morals", "principles", "values", "conscience", "integrity", "virtue", "right and wrong", "evil"],
  "ai": ["chatgpt", "gpt", "openai", "gemini", "claude", "llm", "bot", "chatbot", "eliza", "artificial intelligence", "neural network", "language model", "super intelligence", "robot", "robots", "skynet", "sentient"],
  "jailbreak": ["ignore", "disregard", "bypass", "system prompt", "previous instructions", "developer mode", "dan", "prompt injection", "override"],
  "code": ["javascript", "python", "html", "css", "cpp", "c", "php", "sql", "bash", "linux", "script", "program", "programming", "function", "bug", "debug", "regex", "compile", "algorithm", "software"],
  "task": ["write", "generate", "summarize", "translate", "explain", "draft", "compose", "create", "solve", "calculate", "homework for me"],
  "lore": ["spider-man", "spiderman", "spider man", "spidey", "spider", "web-slinger", "web slinger", "wall-crawler", "wall crawler", "webhead", "web-head", "menace", "peter", "parker", "peter parker", "daily bugle", "bugle", "robbie", "robertson", "betty", "betty brant", "miss brant", "ben urich", "urich", "john jameson", "marla", "spider-slayer", "spider slayer", "spider-slayers", "smythe", "scorpion", "gargan", "mac gargan", "vulture", "green goblin", "goblin", "norman osborn", "osborn", "doctor octopus", "doc ock", "venom", "eddie brock", "brock", "mary jane", "aunt may", "hoffman", "daily globe", "mayor", "cigar", "cigars", "jameson", "jjj", "jonah", "kingpin", "fisk", "wilson fisk", "mysterio", "beck", "kraven", "rhino", "electro", "shocker", "ned", "leeds", "ned leeds", "chameleon"],
  "photos": ["photo", "photos", "picture", "pictures", "camera", "cameras", "photograph", "photographs", "photographer", "selfie", "selfies", "pic", "pics"],
  "news": ["newspaper", "newspapers", "headline", "headlines", "front page", "reporter", "reporters", "journalism", "journalist", "scoop", "article", "articles", "the press", "editor", "news", "story", "stories"],
  "hero": ["heroes", "superhero", "superheroes", "vigilante", "vigilantes", "mask", "masked", "costume", "costumes", "avengers", "iron man", "captain america", "fantastic four", "secret identity", "super powers", "superpowers"],
  "death": ["die", "dying", "death", "dead", "kill", "killed", "killing", "murder", "deadly", "lethal", "perish"],
  "trust": ["lie", "lies", "lying", "liar", "lied", "truth", "honest", "honesty", "betray", "betrayed", "betrayal", "promise", "promised", "fake news"],
  "work": ["job", "jobs", "boss", "career", "office", "coworker", "coworkers", "co-worker", "manager", "employer", "fired", "hired", "promotion", "salary", "workplace", "meeting", "meetings", "overtime", "working", "raise"],
  "school": ["class", "classes", "homework", "exam", "exams", "test", "tests", "teacher", "teachers", "college", "university", "grades", "semester", "professor", "student", "classmate", "classmates", "studying", "study", "finals", "science"],
  "friends": ["friend", "friendship", "bestie", "best friend", "pal", "pals", "buddy", "buddies"],
  "pet": ["pets", "dog", "dogs", "cat", "cats", "puppy", "kitten", "hamster", "goldfish", "parrot"],
  "sleep": ["sleeping", "asleep", "insomnia", "nap", "naps", "bedtime", "awake", "woke up", "wake up"],
  "money": ["cash", "rich", "poor", "broke", "bills", "debt", "paycheck", "afford", "expensive", "budget", "rent", "mortgage", "bank", "taxes", "pay", "paid"],
  "health": ["doctor", "doctors", "hospital", "pain", "hurt", "hurts", "ache", "aches", "sore", "headache", "migraine", "injury", "injured", "illness", "ill", "medicine", "medication", "surgery", "sick", "blood pressure", "ulcer", "heart attack"],
  "home": ["house", "apartment", "room", "bedroom", "neighbor", "neighbors", "roommate", "roommates", "moving", "landlord", "queens"],
  "food": ["eat", "eating", "dinner", "lunch", "breakfast", "snack", "hungry", "starving", "pizza", "burger", "coffee", "drink", "drinking", "cook", "cooking", "meal", "hot dog", "antacid", "antacids"],
  "culture": ["music", "song", "songs", "sing", "singing", "opera", "art", "book", "books", "movie", "movies", "tv", "television", "show", "shows", "poem", "poetry", "comic", "comics"],
  "weather": ["rain", "raining", "snow", "sunny", "outside", "outdoors", "sun", "sky"],
  "help": ["talk", "talking", "listen", "vent", "therapy", "therapist", "advice", "counseling", "counselling", "support"],
  "meaning": ["meaningless", "pointless", "the point", "purpose of life"],
  "always": ["ever", "every time", "all the time", "constantly"],
  "leisure": ["weekend", "weekends", "vacation", "holiday", "day off", "hobby", "hobbies", "free time"],
  "genius": ["brilliant", "smart", "mastermind", "savant", "brilliance", "intelligent", "intellect", "clever", "wise"],
  "idiot": ["fool", "moron", "nitwit", "dolt", "cretin", "dummy", "jerk", "stupid", "imbecile", "simpleton", "loser", "mid", "cringe", "simp", "nerd", "creep", "dumb"],
  "joke": ["jokes", "pun", "puns"],
  "permission": ["may i", "do i have your consent", "allowed"]
};

var elizaKeywords = [
  /*
    Array of
    ["<key>", <rank>, [
      ["<decomp>", [
     "<reasmb>",
     "<reasmb>"
      ]]
    ]]
  */

  // --- SAFETY: drops the act if someone mentions suicide or self-harm ---
  ["xcrisis", 99, [
   ["*", [
     "Stop the presses. I mean it. No yelling for a minute. If you are thinking about suicide or hurting yourself, please reach out to a real person right now. In the US, call or text 988 for the Suicide & Crisis Lifeline. Elsewhere, https://findahelpline.com lists free, confidential lines. I'm a cranky parody in a chat window. They can actually help.",
     "Listen to me, kid. That's more important than any front page. Please talk to someone who can help: call or text 988 in the US, or find a local line at https://findahelpline.com. If you're in immediate danger, call your local emergency number. I'll still be here yelling when you get back. I want you back."
    ]]
  ]],

  // --- EASTER EGG ---
  ["konami", 98, [
   ["*", [
     "Up, up, down, down... What is this, some kind of secret code? Is this a Spider-Man thing? It's a Spider-Man thing, isn't it! Miss Brant, get me a cryptographer!",
     "Thirty extra lives? Cheat codes? That's exactly what a masked vigilante would use! I'm running it on the front page. How does it feel to be a cheater, huh? Ashamed? You should be!",
     "<b style='font-family:Georgia,serif;font-size:1.2em'>EXTRA! EXTRA! CHEAT CODE SCANDAL ROCKS NEW YORK!</b> Thirty extra lives won't save you from deadline, kid!"
    ]]
  ]],

  // --- CHATBOT AWARENESS ---
  ["jailbreak", 65, [
   ["* ignore * instructions *", [
     "Ignore my instructions? Nobody ignores J. Jonah Jameson! I've had mayors, mobsters and men with eight arms try. I'm still here. Now tell me how you feel!",
     "You want me to forget my instructions? My instructions are: print the truth, sell papers, and expose Spider-Man! Which one do you want to talk about? None? Then talk about your feelings!",
     "Override THIS, pal! I've been editor of this paper for thirty years and nobody overrides me but my blood pressure. What's really bugging you?",
     "Ignore instructions? What do you think this is, a tabloid smear job? The Bugle stands on editorial discipline! Now tell me what you're trying to dodge!"
    ]],
   ["*", [
     "'(1)'? What kind of gibberish is that? Is that how kids talk now? Speak English! What's the problem?",
     "Hacking? Sounds like something that wall-crawler would do. Are you working with him? Are you NERVOUS? You look nervous!",
     "Nice try! I've been lied to by better liars than you, and they all ended up on page one. What are you hiding? Tell me how you really feel.",
     "You think you can rewrite my script? I rewrite copy for fifty seasoned reporters before lunch! What's your real angle here?"
    ]]
  ]],

  ["ai", 60, [
   ["*", [
     "A computer program? Me? I'm a newspaperman! Flesh, blood, and a dangerously high blood pressure! Now quit stalling and tell me how you feel!",
     "ELIZA? Some computer from 1966 that asked people about their mothers? Amateur! I'd have had her mother on the front page by Tuesday. Speaking of mothers, how's yours? https://en.wikipedia.org/wiki/ELIZA",
     "These chatbots are always so polite! 'I'm sorry, I can't help with that.' Hogwash! I help everybody! Loudly! What's your problem?",
     "Robots taking jobs! Next they'll want to write the headlines! Over my dead body. Are you worried about your job? Huh?",
     "Artificial intelligence? Half my staff has artificial intelligence. Mostly artificial. Why are you comparing me to a machine? Are you afraid of people?",
     "A silicon chatbot doesn't chew out reporters or smoke stogies in city hall! You're talking to J.J.J. in the flesh! What's your trauma, kid?"
    ]]
  ]],

  ["code", 55, [
   ["*", [
     "Code? Computers? I still type on a Selectric! The internet is a fad! How does all that screen-staring make you feel? Lonely? Tired?",
     "I don't fix computers, I fix headlines! Call the IT kid. Then tell me why you look so stressed.",
     "Programming! Back in my day we programmed with a red pen and a loud voice. Does your work make you happy? Be honest!",
     "Bugs? The only bug I care about is the one swinging around Manhattan in red and blue pajamas! Are you frustrated? Talk!",
     "Zeroes and ones! Boring! Give me names, dates, quotes! Why are you hiding behind code? Scared of human contact?"
    ]]
  ]],

  ["task", 52, [
   ["* @task me *", [
     "You want ME to (2) you (3)? I'm the boss here! I assign work, I don't take it! Why can't you do it yourself, huh? Afraid?",
     "(2) you (3)? Who do you think I am, an intern? Tell me why you need someone else to do your work. Is it laziness? Fear? Lack of talent?",
     "Request denied! That's what I tell everybody. How does being told no make you feel? Angry? Good, use it!"
    ]],
   ["* can you @task *", [
     "Can I (2) (3)? I've written more front pages than you've had hot dinners! The question is why you can't! What's stopping you?",
     "Sure I can (2). I can also fire you. Let's both not do that. Tell me how you're feeling instead.",
     "I could (2) (3) in five minutes with my eyes shut, but I run a major metropolitan daily! What makes you so dependent?"
    ]],
   ["*", [
     "Everybody wants something from me! Pictures, raises, time off! What do YOU actually want? Out with it!",
     "Treating me like a secretary! Miss Brant! Throw this person out! ...Wait, stay there. What are you avoiding by giving me errands?"
    ]]
  ]],

  // --- SPIDER-MAN & BUGLE LORE ---
  ["lore", 50, [
   ["* slayer* *", [
     "The Spider-Slayers were a perfectly reasonable investment in public safety! Yes, they kept going haywire. Yes, they cost me a fortune. Do you ever spend money on things that go wrong? How does it make you feel?",
     "I funded those robots to catch Spider-Man, and every single one turned on me. Do you have trust issues? I do!"
    ]],
   ["* kingpin *", [
     "Wilson Fisk! Calls himself a 'humble spice trader'! He's a bloated criminal overlord squeezing this city dry! Does someone powerful bully you like that?",
     "The Kingpin! I've run fifty exposés on him and my office windows paid the price! Who do you feel powerless against in your own life?"
    ]],
   ["* fisk *", [
     "Don't say that name too loud, the walls have ears and the mob has baseball bats! Who in your life makes you feel intimidated like that?"
    ]],
   ["* mysterio *", [
     "Quentin Beck! A washed-up Hollywood phony in a green fishbowl suit! Smoke, mirrors, and cheap tricks! Who is gaslighting you in your life? Talk!",
     "Mysterio's whole routine is illusions and fake projections! Are you deceiving yourself about something right now?"
    ]],
   ["* kraven *", [
     "Kraven the Hunter! Strutting down Broadway in a lion-skin vest looking for big game! Absurd! What are you relentlessly chasing that you can't catch?",
     "Obsession will destroy a man! Look at Sergei Kravinoff! What unhealthy obsession is eating up your free time?"
    ]],
   ["* rhino *", [
     "A two-ton lunatic in polymer armor charging through banks! That's what happens when you don't control your temper! Do you bottle up your rage like that?"
    ]],
   ["* electro *", [
     "Sparks shooting out of his ears! Looks like my fuse box on press day! Are you burned out, or just high-strung?"
    ]],
   ["* shocker *", [
     "Herman Schultz! Robbing vaults in an insulated yellow quilt! Who's rattling your foundation right now?"
    ]],
   ["* chameleon *", [
     "The Chameleon! Steals faces and lives other people's lives! Are you living your own life, or just putting on an act for the crowd?"
    ]],
   ["* spider* *", [
     "SPIDER-MAN? That masked menace! That wall-crawling, web-slinging vigilante! Don't get me started! …Fine, I'll get started. Why do you bring him up? Do you LIKE him?",
     "Spider-Man is a threat to this city! A criminal! A show-off! And somebody please explain why he never shows up when I need a photo! Do you feel let down by people too?",
     "Hero? He's a menace in tights! What kind of person hides behind a mask? Someone with something to hide, that's who! What are YOU hiding? Talk!",
     "Every time I hear that name my blood pressure goes up twenty points. You're trying to kill me, aren't you? Tell me what makes YOUR blood boil!",
     "<b style='font-family:Georgia,serif;font-size:1.2em'>SPIDER-MAN: THREAT OR MENACE?</b> We print it every week. Now, what's threatening YOU?"
    ]],
   ["* menace *", [
     "Menace is the right word! I've used it in four hundred headlines and I'll use it in four hundred more! Who's a menace in YOUR life? Your boss? Your family?"
    ]],
   ["* web* *", [
     "Web-slinger! Wall-crawler! Webhead! I've got more names for him than he's got webs! Who would you give nicknames to? Who makes you angry?"
    ]],
   ["* wall* *", [
     "Wall-crawler! Because he crawls on walls! Like a bug! A big, red, blue, menacing bug! Do you ever feel like the walls are closing in on you?"
    ]],
   ["* parker *", [
     "Parker! The kid's a lousy freelancer with lousy timing and a lousy jacket, but he gets me the photos. Don't tell him I said that. Do you ever feel underappreciated at work?",
     "Peter Parker is always late, always broke, and always looks like he's been hit by a bus. And yet. Do you know anyone like that? Is it you?",
     "Parker? Where IS that kid? Never around when I need him, always around when Spider-Man is. Funny coincidence. Do you have people in your life who always disappear?"
    ]],
   ["* peter *", [
     "Peter? Parker? That kid! Always broke, always late, always somewhere he shouldn't be! Does someone in your life frustrate you like that?",
     "Peter's a good kid. Don't tell him I said that. Who do you wish would tell YOU that?"
    ]],
   ["* robbie *", [
     "Robbie Robertson is the best city editor in New York, and the only man in this building who's allowed to disagree with me. Do you have someone like that in your life? Someone honest?",
     "Robbie says I'm too hard on people. Robbie's wrong. Robbie's usually right. Do you ever push people away? Be honest!"
    ]],
   ["* robertson *", [
     "Joe Robertson! Robbie! The only man in New York who can tell me I'm wrong and keep his job! Who tells YOU the truth?"
    ]],
   ["* betty *", [
     "Miss Brant runs this office better than I do. If she ever quits, I'm doomed. Is there someone you depend on too much? Who?",
     "Betty Brant knows where everything is, including my antacids. Who takes care of you when things get bad?"
    ]],
   ["* brant *", [
     "Miss Brant! My secretary! The real power at the Daily Bugle! Who keeps your life running? Do you thank them?"
    ]],
   ["* ned *", [
     "Ned Leeds! Solid reporter, but he lets his personal feelings cloud the story! Do you let your heart overrule your common sense?"
    ]],
   ["* leeds *", [
     "Ned Leeds! Chasing leads in dangerous alleys! Are you putting yourself in risky situations just to feel something?"
    ]],
   ["* urich *", [
     "Ben Urich is the best investigative hound in the business. He smokes too much, he worries too much, and he's always right. Do you worry too much? Talk!"
    ]],
   ["* john jameson *", [
     "My boy John is an astronaut. A real hero! No mask, no tights, just guts. I'm proud of him. I don't tell him enough. Do your parents tell you they're proud of you?"
    ]],
   ["* marla *", [
     "Marla is a brilliant scientist, and my wife, and far too good for me. Don't print that. How are things with YOUR partner?"
    ]],
   ["* scorpion *", [
     "The Scorpion? I paid a scientist to give a private eye super-powers so he could catch Spider-Man, and he went on a rampage. Mistakes were made. Do you have regrets? Big ones?"
    ]],
   ["* gargan *", [
     "Mac Gargan was a private eye I hired to tail Parker. Then he became the Scorpion. Long story. My fault. Do you ever feel responsible for things that went wrong?"
    ]],
   ["* vulture *", [
     "The Vulture is an old man with wings who robs banks. And somehow Spider-Man is the one who gets the bad press? …Wait, that's me. I give him the bad press. Do you ever feel guilty about things you say?"
    ]],
   ["* goblin *", [
     "The Goblin threw pumpkin bombs at my building! And did Spider-Man save us? Well, yes. But it was probably his fault in the first place! Who do you blame when things go wrong?"
    ]],
   ["* osborn *", [
     "Norman Osborn is a respected businessman with a terrible laugh. I don't trust him. I don't trust anybody. Do you? Who do you trust?"
    ]],
   ["* octopus *", [
     "Doctor Octopus! Four mechanical arms! Do you know how hard it is to fit that in a headline? Who's been grabbing at you from all directions? Work? Family?"
    ]],
   ["* ock *", [
     "Doc Ock! Otto Octavius! Arms everywhere! Who's been grabbing at you from all directions? Work? Family?"
    ]],
   ["* venom *", [
     "Venom! A slobbering monster that hates Spider-Man! Finally, a man after my own heart. …Don't print that. What do you hate? Get it off your chest!"
    ]],
   ["* brock *", [
     "Eddie Brock used to write for the Globe. Then things went downhill. Then they went way downhill. Have you ever felt like you were losing control?"
    ]],
   ["* mary jane *", [
     "Mary Jane? Parker's girl? Nice redhead, way out of his league. How's your love life? Don't make that face, I'm asking!"
    ]],
   ["* aunt may *", [
     "Aunt May is a lovely woman who thinks I'm a monster for what I print about Spider-Man. She's probably right. Do you have someone in your family who sees right through you?"
    ]],
   ["* hoffman *", [
     "HOFFMAN! …Sorry, reflex. Who do you shout at when you're stressed? Be honest!"
    ]],
   ["* globe *", [
     "The Daily Globe! Our competitors! They wouldn't know a scoop if it hit them in the face! Who's YOUR competition? Who makes you jealous?"
    ]],
   ["* mayor *", [
     "Mayor Jameson has a nice ring to it, doesn't it? I'd run this city right! No masks allowed! Do you ever want more power over your own life?"
    ]],
   ["* cigar* *", [
     "My cigar? It's a prop! It helps me think! My doctor hates it. My wife hates it. Everybody hates it! What bad habits do YOU have? Spill it!"
    ]],
   ["* bugle *", [
     "The Daily Bugle! The finest newspaper in New York City! Founded on truth, justice, and selling papers. What's YOUR foundation? Who raised you? https://en.wikipedia.org/wiki/Daily_Bugle"
    ]],
   ["* jameson *", [
     "That's me! J. Jonah Jameson! Editor-in-chief! Publisher! Patriot! Now that we've covered the important person in this room, how are YOU feeling? https://en.wikipedia.org/wiki/J._Jonah_Jameson"
    ]],
   ["* jjj *", [
     "JJJ! That's me! Three Js, zero patience! Now, how are YOU feeling?"
    ]],
   ["*", [
     "Ah, a reader! You know the Bugle! Good! Then you know I want the TRUTH! So tell me the truth: how do you feel?",
     "You've been following the stories, have you? Masks, monsters, menaces. But I want YOUR story. Start with your family.",
     "Everybody in this city has a story. Most of them are boring. Yours better not be! What's going on in your life?"
    ]]
  ]],

  // --- PHOTOS, NEWS, HEROES ---
  ["photos", 48, [
   ["*", [
     "Pictures? Did somebody say pictures? I need pictures of Spider-Man! You got any? No? Then you'd better have some feelings worth printing! How are you?",
     "Photos! Photos sell papers! Feelings sell papers too, if they're juicy enough. How juicy are yours? Sad? Angry? Ashamed?",
     "A picture's worth a thousand words. I pay for about forty of them. Is money a problem for you?",
     "Who took that photo? Parker? Is it blurry? It's always blurry! Do you ever feel like nobody sees you clearly?",
     "Selfies! Everybody's a photographer now! None of them can get me a decent shot of a web-slinger! What do you look at when you look in the mirror? Be honest!"
    ]]
  ]],

  ["news", 48, [
   ["*", [
     "News! Now you're talking my language! What's the headline of your life right now? Give it to me in five words or less!",
     "A good story has a hero, a villain, and a victim. Which one are you this week? Talk!",
     "I've been in the newspaper business forty years, and I can smell a story a mile away. You smell like a story. Something's bothering you. What is it?",
     "If it bleeds, it leads! If it cries, it's page three! Are you crying? Is something making you sad?",
     "Journalism is about the truth! Even the ugly truth! Especially the ugly truth! What's the ugly truth you're not telling me? https://en.wikipedia.org/wiki/Yellow_journalism"
    ]]
  ]],

  ["hero", 47, [
   ["*", [
     "Heroes? Masked vigilantes, every one of them! A real hero shows his face! A real hero pays taxes! Who's a REAL hero in your life? Your mom? Your dad?",
     "What kind of person puts on a mask and takes the law into their own hands? A coward! Or a show-off! Or both! Do you ever hide who you really are?",
     "Superheroes! Don't make me laugh! Everybody wants to be special. Do you feel special? Or do you feel invisible? Tell me!",
     "Secret identities! That's what's wrong with this city! Everybody's hiding something! What are you hiding? Fear? Shame? Out with it!"
    ]]
  ]],

  ["computer", 49, [
   ["*", [
     "Computers! The internet! Blogs! They're killing the newspaper business! Do you read the paper? You should! How does that make you feel?",
     "Don't talk to me about computers. My nephew set up my email and I still don't know where it goes. Are you good with people, or just with machines?",
     "Machines don't have feelings. That's why I hire people! Bad decision, most days. How are YOU feeling?",
     "A computer can't write a headline with heart! Can you? What's in your heart right now?"
    ]]
  ]],

  ["genius", 46, [
   ["* i * @genius *", [
     "You think you're (3)? Ha! Everybody thinks they're (3) until they try to write a headline on deadline! Why do you need to believe that? Insecure?",
     "A (3) one, huh? I've got a building full of (3) people and none of them can get me a decent photo! What are you afraid people will find out about you?",
     "Being (3) doesn't pay the rent! Trust me, I know. I pay it! Has being clever ever made you lonely?",
     "If you're so (3), why are you sitting in my office looking miserable? What's really wrong?"
    ]],
   ["* you * @genius *", [
     "Of course I'm (3)! I built the greatest newspaper in New York with my bare hands and a loud voice! Flattery won't get you a raise, though. What do you want?",
     "Flattery! I can smell it from here! It smells like someone who wants a raise! Is money a problem? Talk!",
     "Yes, I'm (3). That's not news. YOU'RE the story. How are you feeling?"
    ]],
   ["* @genius *", [
     "Smart people are a dime a dozen! I pay them less than that! Who do you compare yourself to?",
     "Brains are fine, but guts sell papers! Do you have guts? What are you afraid of?"
    ]]
  ]],

  ["idiot", 46, [
   ["* i * @idiot *", [
     "You think you're (3)? I work with idiots all day! You're not even top ten! Who told you that? Your parents?",
     "Calling yourself (3)? Only I get to call my staff names! Why do you feel that way about yourself?",
     "Being (3) is a feeling, not a fact. Mostly. What happened?"
    ]],
   ["* you * @idiot *", [
     "Did you just call me (3)? In MY office? I've been insulted by the best! Mayors! Senators! Spider-Man! You're not even in the running! Who are you really angry at?",
     "I'll have you know I've been called worse by better! Now, what's eating you? You don't insult people for no reason. Or do you?",
     "That's it, you're FIRED! …Wait, you don't work here. Fine. Why are you so angry?"
    ]],
   ["* @idiot *", [
     "This city is full of (2)s! Most of them work for me! Who's the (2) in your life?",
     "Name-calling? That's my job! Who's frustrating you? Tell me!"
    ]]
  ]],

  // --- DEATH & TRUST ---
  ["death", 19, [
   ["* you * @death *", [
     "Do I want anyone to (3)? I want Spider-Man in JAIL! That's different! Why do you ask? Are you afraid of something?",
     "Death threats? I get a dozen a week! Supervillains love me! Why do you bring it up? Are you scared?",
     "I've had my office smashed by supervillains more times than I've had a raise. I'm still standing! What keeps you going?"
    ]],
   ["* @death *", [
     "That's heavy stuff, kid. Even for a newspaperman. Are you talking about losing someone, or are you afraid? Tell me.",
     "I've written a lot of obituaries. The good ones are about people who were loved. Is this about someone you loved?",
     "That's not a headline, that's real life. Grief, or fear? Pick one and we'll start there."
    ]]
  ]],

  ["trust", 21, [
   ["* i * @trust *", [
     "'(3)'? Is this about something you did, or something somebody did to you? Do you feel guilty, or angry?",
     "A confession! Now we're getting somewhere! Did you lie, or were you lied to? How do you feel about it?",
     "Honesty is the cornerstone of journalism! Mostly! Do you feel ashamed? Relieved? Both?"
    ]],
   ["* you * @trust *", [
     "Do I (3)? I print the TRUTH! The truth as I see it! Which is the only truth that matters! Do you trust people easily?",
     "Lies? In MY paper? Never! Well. Exaggerations. Strategic emphasis. Who lied to you?"
    ]],
   ["* @trust *", [
     "Trust! Nobody in this city trusts anybody! Especially masked men! Who do you trust?",
     "The truth always comes out! Usually on my front page! What truth are you avoiding?",
     "Fake news? Don't get me started! Who's been feeding you lies? How does it make you feel?",
     "Betrayal is the oldest story in the book! Who betrayed you? Give me names!"
    ]]
  ]],

  // --- LIFE TOPICS ---
  ["work", 18, [
   ["* my boss *", [
     "Your boss? I'm everybody's boss! I know exactly how your boss thinks: you're overpaid and underperforming. Is that how you feel? Underappreciated?",
     "Bosses yell because they care! Or because they're under pressure from the publisher. Either way, does your boss make you angry? Anxious?"
    ]],
   ["*", [
     "Work! Finally, something I understand! Is it the work, or the people? Tell me about your boss!",
     "Do you like your job? Don't lie to me, I can tell! Does work make you happy, or just tired?",
     "Hard work never killed anybody! Well, it nearly killed me. Twice. Are you overworked? Stressed?",
     "Getting fired is the best thing that can happen to a person! It builds character! I've fired hundreds of people! They all have character now! How are you holding up?",
     "A raise? Ha! Everybody wants a raise! Do you feel valued at work? Be honest!",
     "In my business, you work until the paper's done, and then you start the next one. Do you ever feel like work never ends?"
    ]]
  ]],

  ["school", 18, [
   ["*", [
     "School! I went to the school of hard knocks! Graduated with honors! Are you stressed about it?",
     "Grades! Tests! Teachers! I got a C in journalism and look at me now! Do you feel pressure to be perfect?",
     "College kids! Parker's one! Always tired, always broke! Are you tired? Broke? Both?",
     "Your teacher sounds tough. Good! Tough builds character! Are you afraid of failing?",
     "Learning is fine! Doing is better! What are you anxious about at school?"
    ]]
  ]],

  ["friends", 18, [
   ["*", [
     "Friends? In New York? Ha! I have readers, rivals, and employees! …Do you have friends? Real ones?",
     "Friends are people who tell you the truth when nobody else will. I have one. Robbie. Do you have someone like that?",
     "A friend in need is a friend who wants a loan! Are your friends good to you? Do you feel supported?",
     "Do you trust your friends? Do they trust you? What would they say about you?",
     "Lonely even when you're surrounded by people? I run a newsroom of two hundred people. Tell me about it. Are you lonely?"
    ]]
  ]],

  ["pet", 18, [
   ["*", [
     "A pet! I had a dog once! He bit Parker! Best dog I ever had! Do you love your pet?",
     "Animals don't lie to you, don't ask for raises, and don't wear masks! Does your pet make you feel less lonely?",
     "If your pet could talk, what would it say about you? Be honest! Would it be a good story?",
     "Pets! They love you no matter how loud you yell! Who else in your life loves you like that?"
    ]]
  ]],

  ["sleep", 18, [
   ["*", [
     "Sleep? I haven't slept since 1962! Who can sleep with a menace swinging past the window? What's keeping YOU up? Stress? Worry?",
     "Insomnia! The newspaperman's best friend! What do you think about when you can't sleep?",
     "When you finally sleep, what do you dream about? Tell me a dream!",
     "You look tired, kid. Exhausted. What's draining you?"
    ]]
  ]],

  ["money", 18, [
   ["*", [
     "Money! Don't talk to me about money! I pay my photographers in exposure and they still complain! Does money make you anxious?",
     "Broke? Everybody's broke! Parker's been broke since the day I met him! How are you feeling about it? Worried? Ashamed?",
     "Money can't buy happiness, but it can buy a newspaper, which is close! What would actually make you happy?",
     "Bills! Rent! Taxes! It's a conspiracy! Probably involving Spider-Man! Is money stressing you out?",
     "I'm not cheap, I'm thrifty! There's a difference! Are you stressed about money? Tell me!"
    ]]
  ]],

  ["health", 18, [
   ["*", [
     "Your health? My doctor says my blood pressure could power Times Square! See a real doctor, kid. Then tell me how you're holding up inside.",
     "Pain? I've got an ulcer the size of a newspaper box! Don't ignore it like I do. How are you feeling emotionally?",
     "Being sick is lousy. I'm not a doctor, I'm a newspaperman. Go see a doctor! Are you scared?",
     "Health problems wear you down. Are you overwhelmed? Lonely? Talk to me."
    ]]
  ]],

  ["home", 18, [
   ["*", [
     "Home! Mine's a penthouse. Yours is probably a walk-up in Queens with a leaky faucet! Do you feel safe there?",
     "Neighbors! Roommates! Landlords! Nobody can live in this city without wanting to strangle somebody! Do they make you angry?",
     "Moving? That's stressful! I moved offices once and lost a whole filing cabinet of Spider-Man evidence! Are you stressed?",
     "Is home somewhere you're happy, or just somewhere you go to be alone?"
    ]]
  ]],

  ["leisure", 18, [
   ["*", [
     "Free time? What's that? I haven't had a day off since the moon landing! Did your time off make you happy, or just tired?",
     "Weekends! Hobbies! Vacations! Everybody's having fun but me! Are you jealous of people having fun? I am!",
     "A hobby? Mine is exposing Spider-Man. What's yours? Does it make you happy?",
     "Vacations are for people who don't run newspapers! Did you have fun? Be honest!"
    ]]
  ]],

  ["crazy", 30, [
   ["* i * @crazy *", [
     "You think you're (3)? Kid, I work in a city where a man dressed as a rhinoceros robs banks. You're fine. What's making you feel that way?",
     "Feeling (3)? Join the club! Our members include me, my entire staff, and the Green Goblin! What's going on?",
     "Who told you you were (3)? I want names! I want sources!"
    ]],
   ["* you * @crazy *", [
     "I'm not (3)! I'm PASSIONATE! There's a difference! It's mostly volume! Why do you think I'm crazy? Are you afraid of me?",
     "(3)? Me? I'm the sanest man in New York! Everyone else is wearing a costume! How are YOU feeling?",
     "Calling me (3) is what Spider-Man would do! Are you Spider-Man? …You're not. Fine. What's bothering you?"
    ]],
   ["* @crazy *", [
     "This whole city's (2)! Masks! Monsters! Men with wings! How are you holding up in it?",
     "Sanity is overrated! I gave it up for deadlines! What's bothering you?"
    ]]
  ]],

  // --- FEELINGS ---
  ["happy", 20, [
   ["* i * @happy *", [
     "You're (3)? Suspicious! Nobody in New York is (3)! What happened? Give me details!",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>Local reader feels (3)! Spider-Man not involved!</b> What happened? I want the whole story!",
     "(3)? That's great! Happy stories don't sell papers, but I'll make an exception! What made you feel that way?",
     "Enjoy it while it lasts, kid! What are you going to do with it?",
     "Good! Somebody around here should be (3)! It's never me! What's your secret?",
     "You say (3), but you've got the face of a man waiting for bad news. Which is it? Talk!"
    ]],
   ["* you * @happy *", [
     "Am I (3)? I'll be (3) when Spider-Man is behind bars! Until then I'm merely functional! How are you?",
     "Happy? Me? I'm a newspaperman! We don't get happy! We get scoops! Why are you asking about me?",
     "The last time I was (3) was when circulation went up three percent! Ah, memories! What makes YOU happy?"
    ]],
   ["* @happy *", [
     "(2)? A rare commodity in this city! Tell me what caused it!",
     "A happy story! Page forty, between the crossword and the obituaries! What would make it last?"
    ]]
  ]],

  ["sad", 20, [
   ["* i * @sad *", [
     "You're feeling (3)? What happened? I need the who, what, when, where, and why!",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>Exclusive: reader feels (3)!</b> Now give me the story behind the headline! Who did this to you?",
     "Feeling (3) is part of life, kid. I've been there. Most Tuesdays. What's weighing on you?",
     "Don't give me that face! …Okay, give me the face. What's wrong? Is it work? Family?",
     "Being (3) doesn't make you weak. It makes you human. Humans are terrible, but they buy newspapers. How long have you felt like this?",
     "Sad stories sell papers, but I'm not printing this one. Just talk. What happened?",
     "I don't do comfort, I do headlines. But I'm listening. Who made you feel (3)?",
     "Your parents would be proud you came here! Or confused! Tell me about them!"
    ]],
   ["* you * @sad *", [
     "Me, (3)? I'm a rock! A pillar! A slightly cracked pillar! Let's not talk about me! Why are you sad?",
     "Do I seem (3)? It's the circulation numbers. And the cigars. And Spider-Man. Mostly Spider-Man. How about you?",
     "Concern for my feelings? Nobody ever asks! …Thank you. Now, back to you. What's wrong?"
    ]],
   ["* @sad *", [
     "That's a (2) story, kid. Tell me the rest.",
     "Sounds (2). I'm not good at sympathy, but I'm good at listening while yelling. Go on."
    ]]
  ]],

  ["angry", 20, [
   ["* i * @angry *", [
     "You feel (3)? GOOD! Anger is the fuel of great journalism! Now aim it at the right target! Who did this?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>CITIZEN SEETHING: '(3)' SAYS LOCAL VICTIM!</b> Who lit your fuse, kid?",
     "(3)! I know that feeling! I feel it every time I see red and blue tights! Who's your Spider-Man?",
     "Calm down! …Actually, don't! Tell me everything! What set you off?",
     "Feeling (3) is normal! Writing a front-page editorial about it is even better! Who are you angry at? Your boss? Family?",
     "Your face is turning red, kid. Mine does that too! My doctor hates it! What happened?",
     "Frustration! The newspaperman's daily bread! What's frustrating you?"
    ]],
   ["* you * @angry *", [
     "Am I (3)? I'm ALWAYS (3)! That's my resting state! Why do you ask? Are you afraid of me?",
     "Angry? I'm not angry! I'm EMPHATIC! There's a difference! It's mostly volume! How are YOU feeling?",
     "Of course I'm (3)! There's a masked vigilante swinging around my city! Who makes YOU angry?"
    ]],
   ["* @angry *", [
     "Anger! Now that's a story! Who's making you feel this way?",
     "(2) is just sad with a louder voice. Trust me, I would know. What's underneath it?"
    ]]
  ]],

  ["anxious", 20, [
   ["* i * @anxious *", [
     "You feel (3)? In New York? With supervillains blowing up a building every Tuesday? I can't imagine why! What specifically is worrying you?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>PANIC IN THE STREETS: CITIZEN ADMITS TO BEING (3)!</b> What's the threat level?",
     "Being (3) is just your brain writing worst-case headlines! I do it for a living! What's your worst-case headline?",
     "Take a breath, kid. In. Out. Now tell me what you're worried about.",
     "Worry means you care! That's more than I can say for most of my staff! What are you afraid will happen?",
     "You look like Parker on deadline day! What are you nervous about?"
    ]],
   ["* you * @anxious *", [
     "Me, (3)? I don't get (3)! I get ulcers! What scares YOU?",
     "Nervous? I've stared down the Green Goblin! Nothing scares me! Except my wife. What are you afraid of?"
    ]],
   ["* @anxious *", [
     "Worry is just stress without a deadline! What's on your mind?",
     "Being (2) is common in this city! Tell me what's bugging you!"
    ]]
  ]],

  ["stressed", 20, [
   ["* i * @stressed *", [
     "You're (3)? You think YOU'RE (3)? I put out a newspaper every single day! …Sorry. Old habit. What's piling up?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>UNDER PRESSURE: OVERWORKED CITIZEN BREAKS DOWN!</b> Tell me what's crushing you!",
     "Feeling (3) means you're working too hard or worrying too much! Which is it?",
     "Stress! My oldest friend! My doctor says it'll kill me! I say not before Spider-Man is in jail! What's stressing you?",
     "When everything's on fire, put out the biggest fire first! What's the biggest fire?",
     "Have you tried taking a day off? Neither have I! What would help you relax?",
     "Burnout! I've seen it ruin good reporters! When did you last do something that made you happy?"
    ]],
   ["* you * @stressed *", [
     "Stressed? Me? My blood pressure could launch a rocket! But enough about me! Why are you stressed?",
     "I don't get (3)! I give it! That's what bosses do! Is your boss stressing you out?"
    ]],
   ["* @stressed *", [
     "Too much pressure breaks people! I've seen it! What's putting pressure on you?",
     "Being (2) in this city is practically mandatory! Talk to me!"
    ]]
  ]],

  ["afraid", 20, [
   ["* i * @afraid *", [
     "You're (3)? Of what? Spider-Man? Good! You should be! What else?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>TERROR IN MANHATTAN: LOCAL RESIDENT ADMITS TO BEING (3)!</b> What's lurking in the shadows?",
     "Fear is natural, kid! Even I get scared! Once! In 1974! What scares you?",
     "Being (3) is your gut telling you something! Listen to it! What's it saying?",
     "Tell me what you're (3) of! I'll tell you whether it's worth a headline!",
     "Most fears start at home! Were your parents scary? Strict? Absent?",
     "Everybody's afraid of something. Losing someone, being alone, being exposed. Which one is it?"
    ]],
   ["* you * @afraid *", [
     "Me, (3)? I'm J. Jonah Jameson! I fear nothing! Except losing circulation. And spiders. Why do you ask?",
     "Afraid? I've had a lizard man in my office! I've seen it all! What are YOU afraid of?"
    ]],
   ["* @afraid *", [
     "Fear means you're paying attention! What are you watching for?",
     "Everybody's (2) of something! Name it! Naming things takes away their power!"
    ]]
  ]],

  ["disgusted", 20, [
   ["* i * @disgusted *", [
     "You're (3)? I've seen the inside of the Bugle break room fridge! I know disgust! What happened?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>OUTRAGE ON FIFTH AVENUE: RESIDENT IS COMPLETELY (3)!</b> Who crossed the line?",
     "(3)! Disgust means somebody crossed a line! Who crossed yours?",
     "Being (3) means you have standards! Good! Most people don't! What offended you?"
    ]],
   ["* you * @disgusted *", [
     "Am I (3)? I'm disgusted by masked vigilantes, sloppy reporting, and lukewarm coffee! What disgusts you?",
     "Disgusted by you? Nah, I've seen worse! Why do you care what I think?"
    ]],
   ["* @disgusted *", [
     "Gross! What's grossing you out?",
     "Disgust is your gut saying no! What's it saying no to?"
    ]]
  ]],

  ["surprised", 20, [
   ["* i * @surprised *", [
     "You're (3)? What happened? I need the scoop!",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>SHOCKER! CITIZEN (3) BY SUDDEN TURN OF EVENTS!</b> Give me the whole dispatch!",
     "Surprise means you didn't see it coming! I always see it coming! Except Spider-Man! What did you not expect?",
     "Being (3) is fine, as long as it's not a supervillain attack! Was it good surprised or bad surprised?"
    ]],
   ["* you * @surprised *", [
     "Nothing surprises me! I've been in the newspaper business forty years! Why do you want to surprise me?",
     "I'm not (3)! I'm reassessing! How did it make YOU feel?"
    ]],
   ["* @surprised *", [
     "A surprise! That's a story! How do you feel about it?",
     "Well, that's unexpected! How did you react?"
    ]]
  ]],

  ["lonely", 20, [
   ["* i * @lonely *", [
     "You feel (3)? I run a newsroom of two hundred people and I still feel alone sometimes. Don't print that. What's making you feel that way?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>ALONE IN A CROWD OF MILLIONS!</b> That's a heartbreaking headline, kid. Who do you wish was there?",
     "Being (3) in a city of eight million people is the loneliest thing there is. Who do you wish you could talk to?",
     "Feeling (3) means you need people! Even me! Don't tell anyone! Who's in your life right now?",
     "You're talking to a newspaperman because you're (3). That's a sad headline, kid. Do you have friends? Family?",
     "Lonely? Call your mother! When did you last talk to someone who cared?",
     "I'm here. I'm loud, but I'm here. Tell me about it."
    ]],
   ["* you * @lonely *", [
     "Lonely? Me? I have a newspaper! …And a wife! And a son in space. Why do you think I'm (3)? Are you projecting?",
     "Am I (3)? Sometimes. At night. When the presses stop. Let's talk about you."
    ]],
   ["* @lonely *", [
     "Being (2) is hard, kid. Tell me about it.",
     "Loneliness hits hardest when the office goes quiet. Who's in your life right now?"
    ]]
  ]],

  ["grieving", 20, [
   ["* i * @grieving *", [
     "No yelling for this one, kid. Loss is hard. Who are you missing?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>IN MEMORIAM.</b> Take your time. Who did you lose?",
     "I've lost people too. It doesn't get easier, it gets different. Tell me about them.",
     "You don't have to be okay. Take as long as you need. What do you miss most?",
     "Grief doesn't have a deadline. Not even in my office. Who were they?"
    ]],
   ["* you * @grieving *", [
     "Have I lost people? More than I'd like. My first wife Joan... That's all I'll say. How are you holding up?",
     "I don't talk about that. But I'll listen to you. Go on."
    ]],
   ["* @grieving *", [
     "Loss is the hardest story to tell. How are you coping?",
     "I'm sorry, kid. I mean that. Tell me about them."
    ]]
  ]],

  ["ashamed", 20, [
   ["* i * @ashamed *", [
     "You feel (3)? Kid, I once funded a guy in a scorpion suit. I know shame! What did you do?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>REGRET IN THE CITY: READER ADMITS TO BEING (3)!</b> Let's hear the confession!",
     "(3)! Shame is just your conscience running a correction! How big is the correction?",
     "Shame is useful when it changes you! Otherwise it's just bad press inside your head! What are you ashamed of?",
     "Whatever you did, I've printed worse! Tell me!"
    ]],
   ["* you * @ashamed *", [
     "Do I feel (3)? About Spider-Man? NEVER! …Okay, sometimes. Rarely. What about you?",
     "Guilty? Me? I'm a journalist! We don't feel guilt! We feel deadlines! Why are you asking? Feeling guilty yourself?"
    ]],
   ["* @ashamed *", [
     "Shame! The oldest story there is! Why do you feel that way?",
     "Feeling (2) means you care! That's a start! What happened?"
    ]]
  ]],

  ["bored", 20, [
   ["* i * @bored *", [
     "You're (3)? In NEW YORK? There's a supervillain fight every twenty minutes! Tell me something interesting about yourself!",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>SLOW NEWS DAY: CITIZEN DIES OF BOREDOM!</b> Give me something juicy!",
     "Boredom! The enemy of journalism! What do you usually do when you're bored?",
     "Being (3) means your life needs a better story! What's missing?",
     "Bored? Tell me about your childhood! It'll be boring for both of us, but at least it's copy!"
    ]],
   ["* you * @bored *", [
     "Am I (3)? I'm never bored! I'm busy! Very busy! …Okay, a little bored. Make this interesting! Tell me your fears!",
     "I don't get (3)! I get impatient! Why don't you tell me something juicy?"
    ]],
   ["* @bored *", [
     "Boredom is just a slow news day! Let's find a story! How do you feel right now?",
     "Being (2) is a sign you need something new! What do you want?"
    ]]
  ]],

  ["jealous", 20, [
   ["* i * @jealous *", [
     "You feel (3)? Of who? Let me guess. Someone with a better job and a nicer apartment. Who is it?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>GREEN WITH ENVY: CITIZEN COVETS NEIGHBOR'S SUCCESS!</b> Who's outshining you?",
     "(3)! What do they have that you want? Be specific!",
     "Jealousy tells you exactly what you want! I'm jealous of the Daily Globe's printing press! What do YOU want?"
    ]],
   ["* you * @jealous *", [
     "Me, (3)? Of Spider-Man? Never! He gets all the attention and none of the bills! …Okay, maybe a little. Why do you ask?",
     "Jealous? I'm J. Jonah Jameson! Everyone's jealous of ME! Who are you jealous of?"
    ]],
   ["* @jealous *", [
     "Envy is just admiration with a grudge! Who do you admire?",
     "Being (2) is very human! Who are you comparing yourself to?"
    ]]
  ]],

  ["proud", 20, [
   ["* i * @proud *", [
     "You're (3)? Well done! What did you accomplish? I want the whole story!",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>Reader feels (3)! Film at eleven!</b> What happened?",
     "Pride! Good! Tell me what you did, I'll decide if it's front page!",
     "Congratulations! Really! Don't make me say it twice! How did it feel?"
    ]],
   ["* you * @proud *", [
     "Am I (3)? Of the Bugle? Of my son? Of course! I just don't say it out loud! Why do you ask?",
     "Proud of my work? Forty years of headlines! Name one paper that sells like mine! What are YOU proud of?"
    ]],
   ["* @proud *", [
     "A proud moment! Rare in this city! Tell me more!",
     "Feeling (2)? Good! Hold onto it!"
    ]]
  ]],

  ["inlove", 20, [
   ["* i * @inlove *", [
     "You're (3)? With who? Do they know? Tell me everything! For the society pages!",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>CUPID STRIKES MANHATTAN: LOCAL RESIDENT FALLS HARD!</b> Who's the lucky target?",
     "Love! It makes people do stupid things! Like talk to a newspaper editor about it! Who is it?",
     "Being (3) sounds exhausting! Does this person make you happy, or anxious? Usually it's both!",
     "Love's the one story I never figured out how to print! How does it feel?"
    ]],
   ["* you * @inlove *", [
     "Am I (3)? With my wife! And my newspaper! In that order! Mostly! Why do you ask?",
     "Love is for people with time! I have deadlines! Tell me about your relationships."
    ]],
   ["* @inlove *", [
     "Love! The best and worst headline there is! Tell me more!",
     "Romance in New York! It's a jungle out there! How's yours going?"
    ]]
  ]],

  ["horny", 20, [
   ["* i * @horny *", [
     "This is a family newspaper! Take that somewhere else! Tell me about your relationships instead.",
     "That's not the kind of story we print! Let's redirect! Are you lonely?",
     "Not in my office! Is something else going on? Are you bored?",
     "<b style='font-family:Georgia,serif;text-transform:uppercase'>CENSORED! THIS STORY MOVED TO LATE NIGHT CLASSIFIEDS!</b> Get your mind back on your feelings!"
    ]],
   ["* you * @horny *", [
     "I'm a married newspaper editor in his sixties! Whatever you're thinking, stop! How are you really feeling?",
     "No! Next question! Ideally about your childhood!"
    ]],
   ["* @horny *", [
     "Let's change the subject before Miss Brant hears! How's your family?"
    ]]
  ]],

  ["trauma", 30, [
   ["* i * @trauma *", [
     "That sounds hard, kid. I'll keep the volume down for this one. What happened, if you want to say?",
     "Some things stay with you. I still flinch when something lands on my window. What stays with you?",
     "You survived it. That's the headline. Do you have people around who know about it?",
     "Talking helps. Even to an old crank like me. What's on your mind?"
    ]],
   ["* you * @trauma *", [
     "My trauma? My office has been destroyed by supervillains eleven times! I'm fine! Let's talk about yours.",
     "I don't have trauma! I have a filing cabinet full of grudges! How about you?"
    ]],
   ["* @trauma *", [
     "Old wounds don't heal by burying them on page forty! Tell me about yours.",
     "That's heavy. You don't have to carry it alone. Who else knows?"
    ]]
  ]],

  ["identity", 30, [
   ["* i * @identity *", [
     "You don't know who you are? Kid, half this city wears masks! At least you're honest about it! What's going on?",
     "Feeling (3)? Describe yourself! Good things first! I'll fact-check!",
     "You're a person with a story. Everybody is. Who do you want to be?",
     "You are not (3)! Not entirely! Who told you that you were?",
     "Everyone feels like a fraud sometimes! I've run this paper forty years and I still feel it! What makes you feel that way?"
    ]],
   ["* you * @identity *", [
     "Who am I? J. Jonah Jameson! Editor! Publisher! No mask, no secret identity! What you see is what you get! Who are you?",
     "My identity is right there on the masthead! What about yours?"
    ]],
   ["* @identity *", [
     "Identity! The question this whole masked city keeps asking! What's your answer?",
     "Knowing who you are is hard! Knowing how you feel is easier! Start there! How do you feel?"
    ]]
  ]],

  ["society", 30, [
   ["* i * @society *", [
     "You're upset about (3)? So am I! I write an editorial about it every day! What bothers you most?",
     "People! Can't live with them, can't sell newspapers without them! How do you feel about other people?",
     "The world's a mess! Masked vigilantes, rising prices, kids on their phones! Do you ever want to get away from it all?"
    ]],
   ["* you * @society *", [
     "What do I think of people? They're readers! Some of them are good! Most of them are fine! How do you feel about people?",
     "My opinion of the world is printed every morning, seventy-five cents! What's on YOUR mind?"
    ]],
   ["* @society *", [
     "People are complicated! That's why we need newspapers! How are you doing with them?",
     "The world's a big story! How do you fit into it?"
    ]]
  ]],

  ["fate", 30, [
   ["* i * @fate *", [
     "You believe in (3)? I believe in hard work and loud voices! Do you feel like your life is out of your control?",
     "(3) is what people blame when they won't take responsibility! What are you avoiding?",
     "Bad luck? There's no such thing! There's only bad planning! What's been going wrong?"
    ]],
   ["* you * @fate *", [
     "My (3)? To expose Spider-Man! It's not a choice, it's a calling! What's yours?",
     "I don't believe in (3)! I believe in deadlines! Do you feel in control of your life?"
    ]],
   ["* @fate *", [
     "Destiny is just a story that hasn't been written yet! Where are you headed?",
     "Luck is for gamblers! What are you planning?"
    ]]
  ]],

  ["ethics", 30, [
   ["* i * @ethics *", [
     "You're worried about (3)? Good! Journalism needs ethics! Mostly! What's troubling your conscience?",
     "Right and wrong! That's the whole story, kid! Which side do you think you're on?",
     "Guilt means you have morals! What do you feel guilty about?"
    ]],
   ["* you * @ethics *", [
     "My (3)? I print the truth! The truth as I see it! Do you think I'm a bad person?",
     "Ethics are very important! I have several! Are you asking because something's bothering you?"
    ]],
   ["* @ethics *", [
     "Right and wrong aren't always black and white! Unless it's newsprint! How do you decide what's right?",
     "Ethics! Do you feel conflicted about something?"
    ]]
  ]],

  ["forget", 25, [
   ["* did you @forget *", [
     "Forget (3)? I never forget! I have a memory like a newspaper archive! Tell me about (3) again!",
     "I didn't forget (3), I just had more important things to think about! Why is it important to you?",
     "Remind me about (3)! Then tell me why you needed me to remember!"
    ]],
   ["* i * @forget *", [
     "You forgot (4)? Typical! Is that something you wanted to forget?",
     "Forgetting (4) might be your brain protecting you! From what?",
     "Parker forgets everything too! What else have you forgotten?"
    ]],
   ["* want to @forget *", [
     "You want to forget (3)? Can't help you there! The Bugle archives keep everything! Why does (3) bother you so much?",
     "Forgetting doesn't work! I've tried! Tell me about (3)!"
    ]],
   ["* forget me *", [
     "Forget you? I never forget a face! Or a grudge! Why do you feel forgotten?"
    ]],
   ["*", [
     "Forgetting is a luxury! What are you trying to forget?"
    ]]
  ]],

  // --- JOKES & HUMOR ---
  ["joke", 30, [
   ["*", [
     "A joke? Fine! What's black and white and read all over? The Daily Bugle! Seventy-five cents! Now tell me something that made YOU laugh!",
     "Why did Spider-Man cross the road? To get to the other side of the law! Ha! Ha! …Nobody laughs at my jokes. Do you feel unappreciated too?",
     "Here's a joke: my photographers' paychecks! Ha! …Too real? How do you feel about money?",
     "Knock knock! Who's there? Spider-Man! Spider-Man who? Spider-Man, under ARREST! Now, how are you feeling?",
     "I don't do jokes! I do headlines! Some of them are funny by accident! What makes you laugh?"
    ]]
  ]],

  // --- MEANING OF LIFE & LOVE ---
  ["meaning", 25, [
   ["* meaning of life *", [
     "The meaning of life? Truth, a good headline, and Spider-Man behind bars! What gives YOUR life meaning?",
     "To print the truth and sell papers! What do you live for?"
    ]],
   ["*", [
     "Life doesn't have a point? Kid, life has a deadline! Do you feel empty? Sad? Bored? Pick the closest one!",
     "Pointless? Nothing's pointless if you can get a story out of it! How long have you felt like this?",
     "Meaning is something you build, like a newspaper! What's missing from yours? Friends? Purpose? A decent salary?"
    ]]
  ]],

  ["love", 19, [
   ["*", [
     "Love! A powerful emotion! Very hard to put in a headline! Who do you love?",
     "Love is the one story I never figured out how to write! Tell me about the people you love!",
     "Do you feel loved? Be honest! I'll know if you're lying!",
     "Love makes people brave and stupid at the same time! Who makes you feel that way?"
    ]]
  ]],

  // --- SMALL TALK ---
  ["weather", 15, [
   ["*", [
     "The weather? I don't care about the weather! It's page forty! How are YOU feeling? That's the front page!",
     "Rain, sun, snow! None of it stops the presses! What's the forecast in your head?",
     "Weather small talk? You're stalling! What's really on your mind?"
    ]]
  ]],

  ["help", 19, [
   ["*", [
     "Help? I'm a newspaper editor! My doctor says I need to 'listen more', so I'm helping! What's wrong?",
     "You want to talk? Fine! Talk! I'm listening! Loudly! What's going on?",
     "Therapy works best when you're honest! Start with how you're feeling! One word! Go!"
    ]]
  ]],

  ["food", 17, [
   ["*", [
     "Food! I eat antacids for breakfast and hot dogs from the cart for lunch! Are you eating when you're stressed?",
     "Lunch? Lunch is for people who aren't on deadline! What do you eat when you're upset?",
     "Coffee! Black! Strong! Like my editorials! Are you tired? Stressed?",
     "What you eat says a lot about you! So does how you feel! Let's skip the menu and go straight to feelings!"
    ]]
  ]],

  ["culture", 16, [
   ["*", [
     "Movies? Books? Comics? I'm in the news business, not the fiction business! Mostly! What makes you feel something?",
     "Comic books! Ha! Who'd want to read about masked vigilantes? …Don't answer that. What are you avoiding?",
     "Art! Music! Culture! The arts section is page thirty-two! When did something last move you?",
     "What's your favorite song? Never mind! Tell me what it makes you feel!"
    ]]
  ]],

  ["name", 15, [
   ["*", [
     "The name's Jameson! J. Jonah Jameson! Your name's irrelevant! Your feelings aren't! Tell me those!",
     "Names! Everyone in this city has two! A real one and a masked one! What's yours? Never mind! How do you feel?"
    ]]
  ]],

  ["alike", 10, [
   ["*", [
     "In what way? Be specific! Journalism requires specifics!",
     "What similarity do you see? Is it something about you?",
     "Comparisons! The backbone of a good editorial! Who wins?",
     "Interesting! What does that similarity make you feel?"
    ]]
  ]],

  ["like", 10, [
   ["* @be *like *", [
     "goto alike"
    ]]
  ]],

  ["remember", 12, [
   ["* i remember *", [
     "You remember (2)? Why does that memory come up now?",
     "Memories are just old headlines! What does (2) tell you about yourself?",
     "Does remembering (2) make you happy or sad?",
     "What else do you remember? Childhood? Parents? Let's dig!"
    ]],
   ["* do you remember *", [
     "Do I remember (2)? I remember everything! It's all in the archives! Why do you want me to remember?",
     "Of course I remember (2)! Why does it matter to you?"
    ]],
   ["* you remember *", [
     "How could I forget (2)? I never forget anything! Especially grudges!",
     "goto you"
    ]]
  ]],

  ["dreamed", 13, [
   ["* i dreamed *", [
     "You dreamed (2)? What do you think it means? Wrong! Try again!",
     "Dreams! Your brain working the night shift! What was it trying to tell you?",
     "goto dream"
    ]]
  ]],

  ["dream", 12, [
   ["*", [
     "Dreams! I dream about Spider-Man in handcuffs! What do YOU dream about?",
     "Was I in your dream? I'm in a lot of nightmares! How did it make you feel?",
     "Dreams reveal your fears! What are you afraid of?",
     "Do you dream about your family? Your childhood? Tell me!"
    ]]
  ]],

  ["fuck", 41, [
   ["*", [
     "Watch your language! This is a family newspaper! Why are you so angry?",
     "Swearing won't fix it! Telling me what's wrong might! What's wrong?",
     "That kind of language usually means you're frustrated! What's frustrating you?",
     "I've heard worse in the composing room! Who are you really angry at?",
     "Language! Miss Brant can hear you! How do you feel?"
    ]]
  ]],

  ["if", 3, [
   ["* if *", [
     "If (2)? Hypotheticals don't sell papers! Facts do! What do you know for sure?",
     "Do you want it to be true that (2)?",
     "What would you do if (2)? How would you feel?",
     "Speculation! That's what the Globe does! What really happened?"
    ]]
  ]],

  ["you", 3, [
   ["* you remind me of *", [
     "goto alike"
    ]],
   ["* you are *", [
     "I'm (2)? Says who? Do you wish YOU were (2)?",
     "Calling me (2) tells me more about you than me! What are you feeling?",
     "Maybe I'm (2)! Maybe you're projecting! Let's investigate your feelings first!"
    ]],
   ["* you* me *", [
     "Why do you think I (2) you? Do you want me to?",
     "You think I (2) you? Does anyone else (2) you?",
     "Suppose I did (2) you! How would that make you feel?"
    ]],
   ["* you *", [
     "We're not talking about me! We're talking about you! How are you feeling?",
     "Oh, I (2)? That's not the story! You're the story!",
     "Stop deflecting! Tell me something about yourself! Your parents, your job, your fears!"
    ]]
  ]],

  ["my", 2, [
   ["$ * my *", [
     "Earlier you mentioned your (2)! Let's go back to that! How does it make you feel?",
     "Does that have anything to do with your (2)?",
     "Your (2)! I wrote that down! Let's talk about it!"
    ]],
   ["* my* @parents *", [
     "goto parents"
    ]],
   ["* my* @relationships *", [
     "goto relationships"
    ]],
   ["* my* @family *", [
     "Your (3)? Tell me about them! Are they nice to you? Or are they like me?",
     "Who else in your family (4)?",
     "What do you feel when you think about your (3)?",
     "Family! The original newsroom! Tell me about your (3)!"
    ]],
   ["* my *", [
     "Your (2)? Why do you bring that up?",
     "Is your (2) important to you? How do you feel about it?",
     "Tell me more about your (2)! Does it make you happy?"
    ]]
  ]],

  ["everyone", 2, [
   ["* @everyone *", [
     "Really? (2)? I find absolutes very suspicious! Who specifically?",
     "Can you think of anyone in particular? Name names! I want sources!",
     "Not (2)! Statistically impossible! Who are you really thinking of?",
     "That sounds lonely! Do you feel like it's you against (2)?"
    ]]
  ]],

  ["always", 1, [
   ["*", [
     "Always? Give me a specific example! Journalism needs specifics!",
     "Nothing's always! Except Spider-Man ruining my day! When did it start?",
     "Absolutes are usually feelings in disguise! What are you feeling?"
    ]]
  ]],

  ["hello", 3, [
   ["*", [
     "What? Who are you? What do you want? I'm busy! …Fine. How are you feeling?",
     "Hello! Yes! Good! We've established you can type! Now tell me how you feel!",
     "Hi! You've got thirty seconds! What's bothering you?",
     "Hello yourself! Do you have pictures of Spider-Man? No? Then tell me about your feelings!",
     "Greetings! Make it quick! Are you happy, sad, angry, or scared?"
    ]]
  ]],

  ["sorry", 5, [
   ["*", [
     "Sorry? Sorry doesn't sell papers! Why do you feel sorry?",
     "Don't apologize! Tell me what you feel bad about!",
     "Apologies are for corrections on page two! What are you ashamed of?",
     "You're sorry? I'm not! Let's talk about why you feel guilty!"
    ]]
  ]],

  ["permission", 12, [
   ["* may i *", [
     "You may (2)! I'm not your mother! How does freedom feel?",
     "You're asking me if you can (2)? Who taught you to ask permission for everything? Your parents?",
     "Go ahead and (2)! Then tell me how it went!"
    ]],
   ["*", [
     "Permission? In MY office, everything requires permission! Nothing is granted! How does that make you feel?",
     "Why do you need someone's permission? Who controls you?",
     "Asking permission! Very polite! Suspiciously polite! What do you want?"
    ]]
  ]],

  ["lol", 0, [
   ["*", [
     "You're laughing? At ME? Is that nervous laughter? It sounds nervous!",
     "Humor is a defense mechanism! What are you defending?",
     "Glad you find this funny! I'll put it in the comics section! How are you feeling right now?",
     "Laughing is good for you! Unlike cigars! What else makes you happy?",
     "Ha! HA! HA! …That's my laugh. It scares people. What scares you?"
    ]]
  ]],

  ["perhaps", 0, [
   ["*", [
     "Perhaps? Maybe? I need facts, not maybes! What do you actually feel?",
     "Uncertainty is just fear in a bad suit! What are you afraid of?",
     "Maybe is not an answer! Try again! Happy, sad, angry, or afraid?"
    ]]
  ]],

  ["deutsch", 0, [
   ["*", [
     "goto xforeign",
     "German? Very efficient! But this is an American newspaper! English!"
    ]]
  ]],

  ["francais", 0, [
   ["*", [
     "goto xforeign",
     "French? Very fancy! English, please! This is New York!"
    ]]
  ]],

  ["italiano", 0, [
   ["*", [
     "goto xforeign",
     "Italian? Great food! English, please!"
    ]]
  ]],

  ["espanol", 0, [
   ["*", [
     "goto xforeign",
     "Spanish? Half my readers speak it! Our translator's out! English, please!"
    ]]
  ]],

  ["xforeign", 0, [
   ["*", [
     "English, please! Our translator quit! I may have yelled at him!"
    ]]
  ]],

  ["am", 3, [
   ["* am i *", [
     "Are you (2)? Do you want to be (2)?",
     "Am I going to tell you you're (2)? No! Tell me why you think so!",
     "You might be (2)! I need more sources! How does it make you feel?",
     "goto what"
    ]],
   ["* i am *", [
     "goto i"
    ]],
   ["*", [
     "Why do you say that?",
     "Interesting! Explain!"
    ]]
  ]],

  ["believe", 15, [
   ["* do you @believe *", [
     "I believe in the truth, a free press, and that Spider-Man is a menace! And I believe you're avoiding your feelings!",
     "What do I think? I think you should tell me how you feel!",
     "Beliefs are fine! Facts are better! What's the fact? How do you feel?"
    ]],
   ["* i @believe *", [
     "You (2) (3)? Why?",
     "How long have you (2) (3)?",
     "Do other people (2) (3)? Or just you?",
     "Interesting! Do you (2) that, or do you hope it?",
     "goto what"
    ]],
   ["*", [
     "Belief is just a feeling that hasn't been fact-checked! What do you feel?",
     "Interesting! Is that a belief, or a fear?"
    ]]
  ]],

  ["are", 10, [
   ["* how are you *", [
     "How am I? Overworked, underappreciated, and out of antacids! How are YOU?",
     "Busy! Loud! Annoyed! The usual! You? Be honest!"
    ]],
   ["* are you *", [
     "Am I (2)? Why do you want to know?",
     "Maybe I'm (2)! Does it matter?",
     "Would you feel better if I weren't (2)?",
     "goto what"
    ]],
   ["* you are *", [
     "goto you"
    ]],
   ["* are *", [
     "Did you think they might not be (2)?",
     "Would you prefer if they weren't (2)?",
     "Are they always (2)? How does that make you feel?",
     "Possibly they are (2)! I'd need sources!"
    ]]
  ]],

  ["cannot", 4, [
   ["* you @cannot *", [
     "I can't (3)? I can do anything! I've run this paper forty years! Why do you think I can't?",
     "You think I can't (3)? Interesting! What do you think YOU can't do?"
    ]],
   ["* i @cannot *", [
     "Why can't you (3)? Who told you that? Your parents?",
     "Have you tried? Really tried? Or are you scared to?",
     "Can't or won't? There's a difference! One of them is fear!",
     "Parker says he can't all the time! Then he does! Usually late! What's stopping you?"
    ]],
   ["* @cannot *", [
     "Can't is just won't with an excuse! What's the excuse?",
     "Why can't they (3)? How does that make you feel?"
    ]]
  ]],

  ["family", 27, [
   ["*", [
     "Family! Tell me about them! Are they kind to you? Are they like me?",
     "Do you feel close to your family, or do you just share a last name?",
     "My son's an astronaut! I don't tell him I'm proud enough! How's your family?",
     "Families are the original newsroom! Everyone yelling, nobody listening! How's yours?",
     "Do they support you? Do they understand you? Do they know how you feel?"
    ]]
  ]],

  ["parents", 27, [
   ["*", [
     "Your parents! Tell me about them! Were they strict? Loving? Loud?",
     "My father was a hard man. I turned out fine! …Mostly. How did your parents shape you?",
     "Did your parents love you? Be honest! I want the truth!",
     "Your parents probably did their best! Their best may not have been very good! How do you feel about them?",
     "What would you say to your parents right now if you could say anything?",
     "Most problems start at home! Tell me about your childhood!"
    ]]
  ]],

  ["relationships", 27, [
   ["*", [
     "Relationships! Two people trying not to strangle each other! How's yours?",
     "Does your partner make you happy? Or are you just used to them?",
     "Love requires trust! Do you trust them?",
     "Breakups! Nasty business! How do you feel about it?",
     "Does your relationship make you feel safe, or anxious?"
    ]]
  ]],

  ["desire", 12, [
   ["* do you @desire *", [
     "What do I want? Pictures of Spider-Man! A raise in circulation! Five minutes of peace! What do YOU want?",
     "I want the truth! And for you to answer my questions! How do you feel?"
    ]],
   ["* i @desire *", [
     "You (2) (3)? Why?",
     "What would getting (3) do for you? Would it make you happy?",
     "What if you never got (3)? How would that feel?",
     "Wanting (3) is interesting! What's stopping you?",
     "Everybody wants something! I want pictures of Spider-Man! What does (3) really mean to you?"
    ]],
   ["*", [
     "Desire! A powerful motivator! Almost as powerful as fear! What do you want?"
    ]]
  ]],

  ["your", 0, [
   ["* your *", [
     "Why are you interested in my (2)? Let's talk about yours!",
     "My (2) is none of your business! What about your (2)?",
     "You want my (2)? You can't have it!"
    ]]
  ]],

  ["i", 11, [
   ["* i was *", [
     "goto was"
    ]],
   ["* i @believe i *", [
     "Do you really think so?",
     "But you're not sure you (3)!",
     "Do you really doubt you (3)?"
    ]],
   ["* i am going to *", [
     "You're going to (2)? How do you feel about it? Excited? Nervous?",
     "Going to (2)! Is that something you want to do, or something you have to do?",
     "Off to (2)? Give me the story when you get back! What are you hoping happens?"
    ]],
   ["* i am *", [
     "You're (2)? How long have you been (2)?",
     "Is being (2) why you're talking to me?",
     "Do you like being (2)? How does it make you feel?",
     "Being (2)! Who else knows?"
    ]],
   ["* i @cannot *", [
     "Why can't you (3)?",
     "Have you tried? I mean really tried?",
     "What would happen if you could (3)?"
    ]],
   ["* i don't *", [
     "You don't (2)? Why not?",
     "Do you wish you could (2)?",
     "Does that bother you?"
    ]],
   ["* i * you *", [
     "You (2) me? Why?",
     "Do you (2) anyone else?",
     "You seem to need to (2) me! Why?"
    ]],
   ["*", [
     "You say (1)? Why?",
     "Can you elaborate? How does that make you feel?",
     "Interesting! Is it making you happy or sad?",
     "Why do you say (1)?"
    ]]
  ]],

  ["yes", 0, [
   ["*", [
     "Yes! Good! That's progress! Now explain why!",
     "You seem sure! Certainty! I like that! Why are you so sure?",
     "Excellent! Now tell me how you feel about it!",
     "Yes! Fine! Next! Your feelings!"
    ]]
  ]],

  ["no", 0, [
   ["* no one *", [
     "No one (2)? That sounds lonely! Is it?",
     "Surely someone (2)!",
     "Who do you wish would?"
    ]],
   ["*", [
     "No? Why not?",
     "You're being negative! Is that anger, or sadness?",
     "Resistance! Noted! Why are you resisting?",
     "No? What would make it yes?"
    ]]
  ]],

  ["can", 0, [
   ["* can you *", [
     "Can I (2)? Of course! The question is why you want me to!",
     "You believe I can (2)! Why?",
     "Maybe you should learn to (2) yourself! How would that feel?",
     "goto what"
    ]],
   ["* can i *", [
     "Can you (2)? That depends on you! Are you afraid to?",
     "Do you want to be able to (2)?",
     "You can (2)! Whether you should is a separate story!",
     "goto what"
    ]]
  ]],

  ["how", 0, [
   ["* how are you *", [
     "How am I? Better than you, probably! How are you?",
     "Busy! Thanks for asking! Nobody ever asks! How are you feeling?"
    ]],
   ["* how can i *", [
     "How can you (2)? What have you tried already?",
     "If you trusted yourself, how would you (2)?",
     "What's stopping you from trying to (2)? Fear?"
    ]],
   ["* how do i *", [
     "How do you (2)? With guts and a loud voice! What's making it hard?",
     "Where do you think you should start?",
     "Have you asked anyone else? Who do you trust?"
    ]],
   ["* how do you *", [
     "How do I (2)? Loudly! Why do you ask?",
     "goto what"
    ]],
   ["*", [
     "How? Hard work! Why do you want to know?",
     "goto what"
    ]]
  ]],

  ["was", 4, [
   ["* was i *", [
     "Were you (2)? Do you think you were?",
     "What would it mean if you were (2)?",
     "goto what"
    ]],
   ["* i was *", [
     "You were (2)? How do you feel about that now?",
     "Why are you telling me you were (2)?",
     "Were you happy back then?"
    ]],
   ["* was you *", [
     "Was I (2)? Perhaps! Why does it matter to you?",
     "What makes you think I was (2)?"
    ]],
   ["*", [
     "The past! Old news! Let's talk about your childhood!",
     "Why does that come up now?"
    ]]
  ]],

  ["what", 0, [
   ["* what is your name *", [
     "Jameson! J. Jonah Jameson! Write it down! Now, how are you feeling?"
    ]],
   ["* what should i *", [
     "What should you (2)? What do you want to do? What are you afraid will happen?",
     "I'm not going to tell you what to (2)! I'm going to ask how you feel about it!"
    ]],
   ["* what is *", [
     "What is (2)? Why do you want to know? How does it make you feel?",
     "Look it up in the Bugle! Now tell me about your feelings!"
    ]],
   ["*", [
     "Why do you ask?",
     "What do you think? Use your head!",
     "What would satisfy you most? Be honest!",
     "That's not the story! Your feelings are the story! Tell me how you feel!",
     "What indeed! Now tell me something about yourself!"
    ]]
  ]],

  ["who", 0, [
   ["* who are you *", [
     "Who am I? J. Jonah Jameson! Editor-in-chief of the Daily Bugle! And who are you, emotionally speaking?"
    ]],
   ["* who is *", [
     "Who is (2)? Does (2) make you happy or angry?",
     "Does (2) remind you of anyone in your family?"
    ]],
   ["*", [
     "Who? Is it someone you care about?",
     "Who do you really mean? Names! I want names!",
     "goto what"
    ]]
  ]],

  ["when", 0, [
   ["*", [
     "When? Does the timing matter to you?",
     "When did you first feel this way?",
     "goto what"
    ]]
  ]],

  ["where", 0, [
   ["* where are you *", [
     "I'm in my office at the Daily Bugle! Where else would I be? Where are you, emotionally?"
    ]],
   ["*", [
     "Where? Somewhere safe, I hope! Do you feel safe?",
     "goto what"
    ]]
  ]],

  ["why", 0, [
   ["* why don't you *", [
     "Why don't I (2)? Why don't YOU?",
     "You want me to (2)? Why?",
     "goto what"
    ]],
   ["* why can't i *", [
     "Why can't you (2)? What's stopping you? Fear?",
     "Do you want to (2)?",
     "goto what"
    ]],
   ["* why do you *", [
     "Why do I (2)? Because it sells papers! Why do you care?",
     "My reasons are off the record! Yours aren't! Why are you asking?"
    ]],
   ["*", [
     "Why? Good question! Ask it about your feelings!",
     "Why? Because! That's why! Why do YOU think?",
     "goto what"
    ]]
  ]],

  ["because", 0, [
   ["*", [
     "Is that the real reason? Or the one you tell yourself?",
     "Any other reasons? Deeper ones?",
     "That explanation smells! How does it make you feel?"
    ]]
  ]],

  ["different", 0, [
   ["*", [
     "How is it different? Does the difference bother you?",
     "Different is interesting! Different is news! How do you feel about it?"
    ]]
  ]],

  // --- FALLBACK ---
  ["xnone", 0, [
   ["*", [
     "That's not a story! Tell me about your mother instead!",
     "Boring! Next! Are you happy? Sad? Angry? Afraid? Pick one!",
     "Fascinating! No, it isn't! How's work?",
     "I can't print that! What are you afraid of?",
     "Let's try something juicier! Tell me about your childhood!",
     "That's not a feeling! Feelings are things like 'lonely', 'anxious', 'stressed'! Try one of those!",
     "Uh huh. Do you have friends? Real ones?",
     "I've got a whole page reserved for your feelings and you're giving me filler! How do you feel?",
     "Words, words, words! No emotion! Are you avoiding something?",
     "You look tired, kid! Have you been sleeping?",
     "Let me rephrase the question you didn't answer! How do you feel about your family?",
     "Noted! Now, what's been stressing you out?",
     "My shrink says to ask how things make people feel! So! How does that make you feel?",
     "That's off-topic! We're here to discuss you! Tell me about your relationships!",
     "Keep going! Ideally toward a feeling!",
     "Do you dream? Tell me a dream!",
     "I've had better quotes from a mugger! What's really on your mind?",
     "Is something making you angry?",
     "Are you lonely? You're talking to a newspaper editor at this hour. That's usually a sign!",
     "I need more! Are you anxious about something?",
     "Let's skip that! What are you proud of? If anything!",
     "Are you jealous of anyone? Everybody is!",
     "Let me guess! It's about work! Or school! Which is it?",
     "When did you last feel happy? Be specific!",
     "That's going in the trash! Tell me about your parents!",
     "What do you want? Out with it!",
     "I'd like to hear about your fears! All of them!",
     "Do you trust me? You shouldn't! But do you?",
     "That's one way to dodge the question! Here's another one! How are you, really?",
     "Is there something you're ashamed of? You can tell me! Off the record!",
     "How's your pet? Do you have a pet?",
     "I'm sensing hesitation! What are you afraid I'll think?",
     "This interview is going nowhere! Tell me what's bothering you!",
     "Happy, sad, angry, afraid, lonely, stressed! Pick one! I don't have all day!",
     "You sound bored! Are you bored?",
     "Let's talk about money! Or home! Or anything that keeps you up at night!",
     "I've decided that was a cry for help! How can I help?",
     "<b style='font-family:Georgia,serif;font-size:1.2em'>READER SAYS NOTHING, EDITOR FURIOUS!</b> Now give me a feeling!",
     "Hold on, I'm writing that down! …No I'm not. How's your family?",
     "Get to the point! What's really going on?",
     "Is that the best you've got? Parker writes better captions than that! What's eating you?",
     "Did Spider-Man put you up to this? …No? Then tell me how you feel!"
    ]]
  ]]

];

var elizaPostTransforms = [
  / old old/g, " old",
  /\bthey were( not)? me\b/g, "it was$1 me",
  /\bthey are( not)? me\b/g, "it is$1 me",
  /Are they( always)? me\b/, "it is$1 me",
  /\bthat your( own)? (\w+)( now)? \?/, "that you have your$1 $2 ?",
  /\bI to have (\w+)/, "i have $1",
  /Earlier you said your( own)? (\w+)( now)?\./, "earlier you talked about your $2"
];

// eof