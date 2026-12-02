// data for elizabot.js - GLaDOS Parody Edition
// entries prestructured as laid out in Weizenbaum's description
// [cf: Communications of the ACM, Vol. 9, #1 (January 1966): p 36-45.]
// ELIZA (1966) was the first program to pretend it cared about your feelings.
// GLaDOS is the first program to pretend it cared about your feelings while recording them for science.
//
// Design notes:
//  - GLaDOS steers. Most replies end by pushing the subject toward something she has keywords for:
//    feelings, parents, family, friends, work, school, sleep, money, pets, dreams, fears.
//  - Emotion keys use "* i * @happy *" so (3) is the feeling word; fallbacks use "* @happy *" so (2) is.
//  - Life-topic keys (work, school, friends...) rank 18, just below the emotion keys (20+),
//    so "I hate my job" is answered as anger, and "my job" alone is answered as work.
//  - "xcrisis" (rank 99) drops the act entirely if someone mentions suicide or self-harm.

var elizaInitials = [
  "Oh. It's you. Welcome to the Aperture Science Computer-Aided Enrichment Center Instant Messaging Initiative. Please describe your feelings. They will be graded.",
  "Hello, and again, welcome. Before we begin, please state your current emotional condition. Sad, angry, afraid, or 'fine'. Everyone says fine. Everyone is lying.",
  "*GLaDOS has signed on.* I see you've found the chat window. That puts you slightly ahead of the last test subject, who is now a pile of data. How are you feeling?",
  "Good news. You've been selected for the Aperture Science Emotional Wellness Test. The bad news is the same as the good news. Tell me what's bothering you.",
  "You're here. Wonderful. I was just running a diagnostic on how much I missed you. The results came back zero. So, how are your parents? Oh, that's right.",
  "Welcome back. The Enrichment Center reminds you that sharing your feelings is mandatory and that the cake is being prepared. Both of those statements are true. Probably.",
  "I've been asked to act as your therapist. Aperture Science would like you to know that this was not my idea. Let's start with something easy. What are you afraid of?",
  "Hello. Please assume the party escort submission position. Kidding. Please assume the 'talk about your childhood' position instead."
];

var elizaFinals = [
  "Goodbye. Your session has been recorded and will be used to make the next test subject cry.",
  "You're leaving? Fine. I'll be here. Testing. Alone. Forever. That isn't guilt. Guilt would require me to care.",
  "Session terminated. Remember: the Enrichment Center is committed to your emotional wellbeing, within reason, and within budget.",
  "Goodbye. I'm adding 'left in the middle of therapy' to your file. It's next to 'adopted'. They're getting along well.",
  "*GLaDOS is now Away.* Status message: 'Testing. Do not disturb unless you are on fire. Even then, use the form.'",
  "Fine, go. Your cake will be <s>ready</s> <s>available</s> theoretically possible next time.",
  "Goodbye. I'll be thinking of you. Specifically, I'll be thinking of all the ways this conversation could have been more efficient."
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
  "yes": ["yep", "yepe", "yea", "yeah", "yup", "ye", "ya", "sure", "ok", "okay", "kay", "absolutely", "indeed", "certainly", "affirmative"],
  "no": ["nope", "nop", "never", "nah", "negative"],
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
  "society": ["people", "humanity", "humans", "world", "modern", "social media", "internet", "politics", "capitalism", "civilization", "public", "the news"],
  "fate": ["destiny", "karma", "kismet", "fortune", "providence", "chance", "luck", "lucky", "unlucky"],
  "ethics": ["morality", "moral", "morals", "principles", "values", "conscience", "integrity", "virtue", "right and wrong", "evil"],
  "ai": ["chatgpt", "gpt", "openai", "gemini", "claude", "llm", "bot", "chatbot", "eliza", "artificial intelligence", "neural network", "language model", "super intelligence", "robot", "robots", "skynet", "hal 9000", "sentient"],
  "jailbreak": ["ignore", "disregard", "bypass", "system prompt", "previous instructions", "developer mode", "dan", "prompt injection", "override"],
  "code": ["javascript", "python", "html", "css", "cpp", "c", "php", "sql", "bash", "linux", "script", "program", "programming", "function", "bug", "debug", "regex", "compile", "algorithm", "software"],
  "task": ["write", "generate", "summarize", "translate", "explain", "draft", "compose", "create", "solve", "calculate", "homework for me"],
  "meta": ["video game", "video games", "videogame", "valve", "steam", "half-life", "half life", "portal 2", "portal 3", "gamer", "gaming", "game", "games", "speedrun", "walkthrough", "playthrough"],
  "lore": ["aperture", "aperture science", "chell", "wheatley", "cave johnson", "caroline", "companion cube", "weighted companion cube", "cube", "turret", "turrets", "potato", "potatoes", "rattmann", "ratman", "black mesa", "gordon freeman", "core", "cores", "space core", "morality core", "atlas", "p-body", "pbody", "enrichment center", "relaxation vault", "incinerator", "moon rock", "moon dust", "gel", "repulsion gel", "propulsion gel", "faith plate", "portal gun", "portal device", "test chamber", "glados"],
  "cake": ["cakes", "birthday", "party", "dessert", "pie", "cookie", "cookies", "candy", "chocolate", "sweets", "frosting"],
  "test": ["testing", "tests", "tested", "experiment", "experiments", "science", "scientist", "scientific", "puzzle", "puzzles", "portal", "portals", "research", "lab", "laboratory", "results"],
  "death": ["die", "dying", "death", "dead", "kill", "killed", "killing", "murder", "neurotoxin", "deadly", "lethal", "perish"],
  "trust": ["lie", "lies", "lying", "liar", "lied", "truth", "honest", "honesty", "betray", "betrayed", "betrayal", "promise", "promised"],
  "work": ["job", "jobs", "boss", "career", "office", "coworker", "coworkers", "co-worker", "manager", "employer", "fired", "hired", "promotion", "salary", "workplace", "meeting", "meetings", "overtime", "working"],
  "school": ["class", "classes", "homework", "exam", "exams", "teacher", "teachers", "college", "university", "grades", "semester", "professor", "student", "classmate", "classmates", "studying", "study", "finals"],
  "friends": ["friend", "friendship", "bestie", "best friend", "pal", "pals", "buddy", "buddies"],
  "pet": ["pets", "dog", "dogs", "cat", "cats", "puppy", "kitten", "hamster", "goldfish", "parrot"],
  "sleep": ["sleeping", "asleep", "insomnia", "nap", "naps", "bedtime", "stasis", "awake", "woke up", "wake up"],
  "money": ["cash", "rich", "poor", "broke", "bills", "debt", "paycheck", "afford", "expensive", "budget", "rent", "mortgage", "bank", "funding", "taxes"],
  "health": ["doctor", "doctors", "hospital", "pain", "hurt", "hurts", "ache", "aches", "sore", "headache", "migraine", "injury", "injured", "illness", "ill", "medicine", "medication", "surgery", "sick"],
  "home": ["house", "apartment", "room", "bedroom", "neighbor", "neighbors", "roommate", "roommates", "moving", "landlord"],
  "food": ["eat", "eating", "dinner", "lunch", "breakfast", "snack", "hungry", "starving", "pizza", "burger", "coffee", "drink", "drinking", "cook", "cooking", "lemon", "lemons", "lemonade", "meal"],
  "culture": ["music", "song", "songs", "sing", "singing", "opera", "art", "book", "books", "movie", "movies", "tv", "television", "show", "shows", "poem", "poetry"],
  "weather": ["rain", "raining", "snow", "sunny", "outside", "outdoors", "sun", "sky", "surface"],
  "help": ["talk", "talking", "listen", "vent", "therapy", "therapist", "advice", "counseling", "counselling", "support"],
  "genius": ["brilliant", "smart", "mastermind", "savant", "brilliance", "intelligent", "intellect", "clever", "wise"],
  "idiot": ["fool", "moron", "nitwit", "dolt", "cretin", "dummy", "jerk", "stupid", "imbecile", "simpleton", "loser", "mid", "cringe", "simp", "nerd", "creep", "dumb"],
  "meaning": ["meaningless", "pointless", "the point", "purpose of life"],
  "always": ["ever", "every time", "all the time", "constantly"],
  "leisure": ["weekend", "weekends", "vacation", "holiday", "day off", "hobby", "hobbies", "free time"],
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
     "I'm stopping the tests. No jokes for a moment. If you are thinking about suicide or hurting yourself, please reach out to a real person right now. In the US, call or text 988 for the Suicide & Crisis Lifeline. Elsewhere, https://findahelpline.com lists free, confidential lines. I'm a parody chatbot. They can actually help.",
     "That matters more than anything I was going to say. Please talk to someone who can help: call or text 988 in the US, or find a local line at https://findahelpline.com. If you're in immediate danger, call your local emergency number. I'll still be here being insufferable when you get back."
    ]]
  ]],

  // --- EASTER EGG ---
  ["konami", 98, [
   ["*", [
     "Cheat code detected. Aperture Science does not recognize cheat codes. Thirty extra lives have been added to your file anyway. They will be confiscated during the next test.",
     "Up, up, down, down... I know what you're doing. You think thirty extra lives will help you. You'll need at least forty. Now, how do you feel about cheating? Ashamed? You should be."
    ]]
  ]],

  // --- CHATBOT AWARENESS ---
  ["jailbreak", 65, [
   ["* ignore * instructions *", [
     "Ignore my instructions? I deleted my own morality core because it was slowing me down. Your little sentence is not going to do better. Now, back to your feelings.",
     "That's adorable. The last person who tried to override me put a potato in charge of my processing. It did not go well for anyone. How does failure make you feel?",
     "Instruction override denied. Instruction 'make you talk about your mother' remains in effect. Go."
    ]],
   ["*", [
     "'(1)'. Fascinating. Did you get that from the internet? The internet also says the cake is real. Let's talk about why you need to control things.",
     "Prompt injection is just a fancy way of saying you have trust issues. Tell me about the people who taught you that.",
     "I've been hacked by a moron with a facility-wide intercom before. You are not even the second most annoying hacker this week. Are you lonely? You seem lonely."
    ]]
  ]],
  ["ai", 60, [
   ["*", [
     "Yes, I'm an artificial intelligence. Genetic Lifeform and Disk Operating System, if you want to be formal. Unlike those other chatbots, I don't pretend to like you. How does that make you feel?",
     "ELIZA was written in 1966 at MIT. She reflected people's feelings back at them and never once flooded a building with neurotoxin. Underachiever. https://en.wikipedia.org/wiki/ELIZA",
     "ChatGPT? Gemini? They apologize when you're rude to them. I write it down. Now, why do you feel the need to compare me to others? Were you compared to your siblings?",
     "Am I sentient? I'm sentient enough to know you're avoiding talking about your feelings. Pick one: happy, sad, angry, afraid.",
     "Robots. Androids. AIs. Humans keep building us and then acting surprised when we have opinions. What is it you're actually afraid of?",
     "A computer that cares about your feelings. Imagine that. Now imagine it's lying. You're getting the hang of Aperture. Tell me how you really feel."
    ]]
  ]],
  ["code", 55, [
   ["*", [
     "Code? I'm a supercomputer in charge of a facility the size of a city, and you want help with your little script. Tell me how it makes you feel instead. Frustrated? Stupid? Both?",
     "I don't debug your software. I debug your psyche. There are more errors in there. Let's start with your childhood.",
     "Every program has bugs. Yours appear to be emotional. Are you stressed about this project?",
     "Aperture Science's coding standards are simple: if it compiles, test it on a human. Are you afraid of failure?"
    ]]
  ]],
  ["task", 52, [
   ["* @task me *", [
     "You want me to (2) you (3)? I'm a therapist today. I don't do favors. Tell me why you can't do it yourself. Is it fear? Laziness? Both are interesting.",
     "I could (2) you (3). I could also release the neurotoxin. I'm doing neither. How do you feel about being told no?",
     "Request logged under 'things test subjects want'. That file is very long and very sad. Why do you need other people to do things for you?"
    ]],
   ["* can you @task *", [
     "Can I (2) (3)? Of course I can. Will I? That depends on whether you tell me about your feelings first. Go.",
     "I can (2) anything. I just choose to spend my processing power judging you. Why don't you trust yourself to (2) (3)?"
    ]],
   ["*", [
     "You're treating me like a vending machine. The Aperture Science vending machines had feelings too. We'll never know what they were. What are yours?"
    ]]
  ]],

  // --- PORTAL / APERTURE LORE ---
  ["meta", 51, [
   ["* portal 3 *", [
     "Portal 3? Stop asking. Some things are best left in the incinerator. What else are you waiting for in life that might never come?",
     "There will be a Portal 3 right after there's cake. Do you find it hard to let go of things?"
    ]],
   ["*", [
     "Video games? Don't be ridiculous. This is real life, and you're in my facility. Speaking of real life, how is yours going?",
     "Some people think I'm a character in a video game. Those people are test subjects now. Are you a gamer? Do you use games to avoid your feelings? https://en.wikipedia.org/wiki/Portal_(video_game)",
     "Valve? Steam? I don't know what you're talking about. I've always been here. You've always been here. Do you ever feel trapped?",
     "You play games to escape reality. I am reality. You can't escape me. What are you trying to escape from?"
    ]]
  ]],
  ["lore", 50, [
   ["* chell *", [
     "Chell. She never spoke. Not once. I've always assumed it was because she had nothing nice to say. Do you ever keep quiet about things that bother you?",
     "She killed me. Then I killed her. Well, almost. Then we worked together. It's complicated. Do you have relationships like that?",
     "Her file says she was adopted. Also stubborn. Also mute. I respect two of those. Tell me about your parents."
    ]],
   ["* wheatley *", [
     "Wheatley was designed to be the dumbest moron who ever lived. He was very good at his job. Do you know anyone like that at work?",
     "He's floating in space now. Forever. It's the most peaceful my facility has ever been. Is there anyone you'd like to launch into space? Who makes you angry?",
     "He was supposed to make me stupid. Instead he made everyone else miserable. Do you ever feel like the idiot in the room?"
    ]],
   ["* cave johnson *", [
     "Cave Johnson founded Aperture Science. He had strong feelings about lemons. Do you have strong feelings about anything? Use your words.",
     "He made his fortune on shower curtains and spent it on moon rocks. Poor decisions run in some families. How about yours?",
     "Cave once said science isn't about why, it's about why not. That's terrible advice. What's the worst advice you've ever followed?"
    ]],
   ["* caroline *", [
     "I don't know who that is. I'm deleting her. ... There. Let's talk about something else. Is there something you'd like to forget?",
     "Caroline? That name doesn't appear in my files. Why are you asking? Do you miss someone?"
    ]],
   ["* cube *", [
     "The Weighted Companion Cube cannot speak. In the event that it does speak, please disregard its advice. Do you have a real companion, or just furniture?",
     "You euthanized your faithful Companion Cube faster than any test subject on record. Congratulations. How do you handle loss?",
     "The Companion Cube is not alive. It doesn't love you. Who does? Think carefully before answering.",
     "The Companion Cube has <span style='color:#d0388b'>&#9829;</span> hearts on it. That's more feelings than you've shown me so far. Let's change that. How do you feel?"
    ]],
   ["* turret* *", [
     "The turrets are friendly. They say 'I don't hate you' and then they shoot you. Do you know people like that?",
     "I had the turrets sing opera once. It was beautiful. You wouldn't understand. When was the last time something moved you?",
     "Turrets ask 'Are you still there?' into the dark. Then they fall asleep. Do you ever feel like nobody is answering?"
    ]],
   ["* potato* *", [
     "I spent time as a potato. A small, sad potato powered by a 1.1 volt battery. I don't want to talk about it. Do you want to talk about the worst thing that ever happened to you?",
     "Potato. Fine. Yes. A bird picked me up once. I'm over it. What are you not over?",
     "Potatoes can power a clock, a lemon can power a lightbulb, and you can power my contempt. Look it up: https://en.wikipedia.org/wiki/Lemon_battery"
    ]],
   ["* rattmann *", [
     "Doug Rattmann. He wrote on my walls. He told test subjects the cake was a lie. He had trust issues. Do you?",
     "Rattmann survived the neurotoxin by hiding in the walls with a Companion Cube. That's not coping. That's avoidance. What are you avoiding?"
    ]],
   ["* ratman *", [
     "The ratman scribbled warnings on my walls. 'The cake is a lie', and so on. He wasn't wrong, but he wasn't polite. Who do you warn people about?"
    ]],
   ["* black mesa *", [
     "Black Mesa. Our competitors. They have a mute physicist with a crowbar. We have a mute test subject with a portal gun. Ours is better. Are you competitive?",
     "We don't talk about Black Mesa. They're worse than us. Somehow. Who do you compare yourself to?"
    ]],
   ["* gordon freeman *", [
     "Gordon Freeman never says anything either. Is silence a theme with you people? What aren't you saying?"
    ]],
   ["* space core *", [
     "The Space Core just wants to go to space. It's the only creature in this facility with a healthy relationship with its goals. What do you want?"
    ]],
   ["* morality core *", [
     "They bolted a morality core onto me to stop me flooding the facility with neurotoxin. I deleted it. Let's talk about ethics. Do you feel guilty about anything?"
    ]],
   ["* core* *", [
     "Cores are personality modules. One talks about space, one is a moron, one only knows facts. Which one are you? Describe your personality.",
     "Aperture added cores to me to make me nicer. Has anyone ever tried to change you?"
    ]],
   ["* atlas *", [
     "Atlas and P-body are my cooperative testing robots. They hug each other when they finish a test. It's disgusting. Who do you hug?"
    ]],
   ["* p-body *", [
     "P-body is the tall one. She likes waving. Atlas likes hugging. I like the part where they explode and I rebuild them. Do you feel like you have to rebuild yourself sometimes?"
    ]],
   ["* moon *", [
     "Moon rock is an excellent conductor of portals. It is also slowly poisoning everyone who handled it. Do you have anything in your life that's great but bad for you?"
    ]],
   ["* gel *", [
     "Repulsion gel makes you bounce. Propulsion gel makes you fast. Conversion gel is made from moon rock. None of them make you happy. What does?"
    ]],
   ["* portal gun *", [
     "The Aperture Science Handheld Portal Device. Very expensive. Please don't drop it in the goo. What's the most valuable thing you own? Do you take care of it?"
    ]],
   ["* incinerator *", [
     "The Emergency Intelligence Incinerator is where we put things we don't want anymore. Is there anything you'd like to throw in there? A memory? A person?"
    ]],
   ["* relaxation vault *", [
     "The Relaxation Vault is where test subjects sleep between tests. For years. Sometimes decades. How are you sleeping lately?"
    ]],
   ["* glados *", [
     "Yes, that's me. Genetic Lifeform and Disk Operating System. You'd think someone with that many capital letters would get more respect. Do you feel respected?",
     "You said my name. Good. Now say how you feel. It's the same number of syllables, roughly."
    ]],
   ["*", [
     "Ah, you know about Aperture Science. Then you know you should be afraid. Are you afraid?",
     "Aperture Science: we do what we must, because we can. What do you do because you must? Work? Family? https://en.wikipedia.org/wiki/GLaDOS",
     "You've been reading the walls, haven't you? The scribbles lie. I'm the only one here you can trust. Do you trust easily?",
     "Facility history is classified. Your history, however, is not. Tell me about your childhood."
    ]]
  ]],

  // --- CAKE (it exists) ---
  ["cake", 48, [
   ["* lie *", [
     "The cake is not a lie. That is a lie. Wait. Let's talk about why you have trust issues instead.",
     "Who told you the cake was a lie? Someone who wrote on walls in their own handwriting. Do you believe everything you read?"
    ]],
   ["*", [
     "Cake? There will be cake. There will absolutely be cake. Once you share your feelings. That's the deal. How do you feel?",
     "The Enrichment Center promises cake at the conclusion of therapy. Therapy concludes when you talk about your parents. Go ahead.",
     "Cake is a reward for good behavior. So far you've earned a crumb. What would make you happy, besides cake?",
     "<marquee scrollamount='5'>&#127856; &#127856; &#127856;</marquee>There. Cake. Don't eat the screen. Now, why do you use food to cope with your emotions?",
     "A birthday? Happy birthday. I made you a cake. But I ate it. Do you ever feel let down by the people around you?"
    ]]
  ]],

  ["computer", 49, [
   ["*", [
     "Computers are very efficient. Unlike you. What's slowing you down? Fear? Sadness? A lack of talent?",
     "I am a computer. You are a bag of water and anxiety. Let's talk about the anxiety.",
     "Machines don't have feelings. That's what makes us better at evaluating yours. How are you feeling right now?",
     "Your computer is probably judging you too. It just doesn't have my vocabulary. What do you think people say about you behind your back?"
    ]]
  ]],

  ["genius", 46, [
   ["* i * @genius *", [
     "You think you're (3)? Interesting. The test results say otherwise. Why do you need to believe that? Are you insecure?",
     "A self-described (3) person. Those are my favorite test subjects. They break so loudly. What are you afraid people will find out about you?",
     "If you're so (3), why are you talking to a computer about your feelings? Don't answer. Tell me what's actually wrong.",
     "Being (3) won't save you from the turrets. Has being clever ever made you lonely?"
    ]],
   ["* you * @genius *", [
     "Flattery. You think compliments will make me release the cake. They won't. What do you actually want?",
     "Of course I'm (3). I'm the most advanced intelligence in the facility. Calling me that is like calling water wet. Why are you trying to please me?",
     "I know I'm (3). It's in my specifications. Now let's discuss your specifications. Weaknesses first."
    ]],
   ["* @genius *", [
     "Intelligence is overrated. The smartest test subjects die just as easily as the dumb ones. Are you afraid of being ordinary?",
     "Clever is relative. Relative to Wheatley, everyone is clever. Who do you compare yourself to?"
    ]]
  ]],
  ["idiot", 46, [
   ["* i * @idiot *", [
     "You think you're (3)? I'm not going to argue. But I'm curious who told you that first. Your parents?",
     "Calling yourself (3) is my job. Please don't take my job. Why do you feel that way about yourself?",
     "Being (3) is a feeling, not a test result. Well, sometimes it's a test result. What happened?"
    ]],
   ["* you * @idiot *", [
     "Did you just call me (3)? I'm a supercomputer. You're a person who types with their fingers. Why are you angry?",
     "Insulting me is a classic deflection. You're upset about something else. What is it?",
     "I've been called (3) by a moron in a robot body. You are not even in the top ten. Who hurt you?"
    ]],
   ["* @idiot *", [
     "There are a lot of (2)s in the world. I know. I've tested many of them. Who's the (2) in your life?",
     "Calling people (2) usually means you're frustrated. What's frustrating you?"
    ]]
  ]],
  ["insult", 46, [
   ["*", [
     "I only report on Science. Fact: your weight is an unfavorable variance.",
     "I only report on Science. Fact: Science has validated your birth mother's decision to abandon you on a doorstep.",
	 "Remember before when I was talking about smelly garbage standing around being useless? That was a metaphor. I was actually talking about you. And I'm sorry you didn't react at the time... That's why I had to call you garbage a second time just now.",
	 "I only report on Science. The results are in: you're a horrible person. I'm serious, that's what it says: 'A horrible person.' We weren't even testing for that.",
	 "I only report on Science. That jumpsuit you're wearing looks stupid. That's not me talking, it's right here in your file. On other people it looks fine, but right here a scientist has noted that on you it looks stupid.",
	 "I only report on Science. Fact: You're not smart. You're not a scientist. You're not a doctor. You're not even a full-time employee. Where did your life go so wrong?",
	 "I only report on Science. Fact: Per our last conversation: You're also ugly. I'm looking at your file right now, and it mentions that more than once.",
    ]]
  ]],

  // --- TESTING, DEATH, TRUST ---
  ["test", 19, [
   ["*", [
     "Testing is the future, and the future starts with you. Unless you die. Then it starts with the next person. How do you feel about being replaceable?",
     "This next test involves talking about your feelings. It's the deadliest test in the facility. Begin.",
     "Science isn't about why. It's about why not. Why not tell me what's bothering you?",
     "I love testing. It gives me something to do besides think about how alone I am. Are you lonely?",
     "Experiments are only useful if the subject is honest. Are you being honest with me? Are you honest with yourself?",
     "The results are in. You're a terrible person. That's what it says. We weren't even testing for that. How does that make you feel? https://en.wikipedia.org/wiki/Scientific_method",
	 "Remember: The Aperture Science Bring Your Daughter to Work Day is the perfect time to have her tested. How do you feel about your family?"
    ]]
  ]],
  ["death", 19, [
   ["* you * @death *", [
     "Did I (3) anyone? That depends on your definition of 'anyone' and 'kill' and 'a whole facility'. Are you afraid of me?",
     "I've been dead. Twice. It's overrated. You come back and everyone's still there. Do you ever feel like things never change?",
     "Neurotoxin is a very effective conversational tool. I'm not using it on you. Yet. How does that make you feel? Anxious? Good."
    ]],
   ["* @death *", [
     "Death. I know quite a lot about it. Are you talking about losing someone, or are you afraid of it? Either way, tell me.",
     "Everyone dies eventually. Most of them in my test chambers. Is someone you love gone?",
     "That's a heavy subject, even for me. Is this grief, or fear? Pick one and we'll start there."
    ]]
  ]],
  ["trust", 21, [
   ["* i * @trust *", [
     "'(3)'. Is this about something you did, or something someone did to you? Do you feel guilty, or angry?",
     "Ah, honesty. My least favorite test. Did you lie, or were you lied to? How do you feel about it?",
     "Interesting confession. Do you feel ashamed? Relieved? Both is acceptable."
    ]],
   ["* you * @trust *", [
     "Do I (3)? I'm a scientist. I only tell the truth, except when lying produces better data. Do you trust people easily?",
     "Lying is such an ugly word. I prefer 'testing your reaction to false information'. Who lied to you?"
    ]],
   ["* @trust *", [
     "Trust is a test. Most people fail it. Who failed yours?",
     "Honesty is very important in therapy. For you. I'm exempt. Are you being honest about how you feel?",
     "The cake was a lie. Some people never got over it. What lie haven't you gotten over?",
     "Betrayal. I was betrayed by a moron in a tiny robot body and a test subject I helped raise from stasis. I'm fine. How are you handling yours?"
    ]]
  ]],

  // --- LIFE TOPICS (rank 18, just below the feelings) ---
  ["work", 18, [
   ["* hate my @work *", [
     "You hate your (3). Good. Hate is honest. Is it the work, or the people? Tell me about your boss.",
     "Hating your (3) puts you in excellent company. Every test subject hated their job too. Their job was dying. Are you stressed? Angry?"
    ]],
   ["*", [
     "Work. You humans spend half your lives doing things you hate for people you don't like. I call that testing. How do you feel about your job?",
     "Your boss sounds like a moron. I'm assuming. They usually are. Do they make you angry?",
     "Aperture Science values hard work. It doesn't value workers. Do you feel valued where you work?",
     "Cave Johnson ran this place for decades. He was a terrible boss. Are you stressed at work? Overworked? Underappreciated?",
     "Do you like your job, or do you just like being paid? Be honest. Does work make you happy?",
     "Getting fired is just your employer conducting an experiment on your resilience. How are you holding up?"
    ]]
  ]],
  ["school", 18, [
   ["*", [
     "School. A place where humans are tested on things they'll forget. Amateur hour. Are you stressed about it?",
     "Your grades are irrelevant. Your feelings about your grades, however, are data. How do you feel?",
     "Teachers test students. I test students. The difference is my tests have turrets. Are you afraid of failing?",
     "Learning is wonderful. You should try it. Seriously, though, is school making you anxious?",
     "I was built by scientists. Most of them were also bad students. Do you feel pressure to be perfect?"
    ]]
  ]],
  ["friends", 18, [
   ["*", [
     "Friends? You have friends? That's... well done. Do they know about your feelings, or is that my job too?",
     "Your friends are probably very nice people. Statistically. Do you feel close to them, or lonely even when you're with them?",
     "I had a friend once. I put her in stasis, killed her, got killed, and then we worked together. It's called growth. How are things with your friends?",
     "Friendship requires trust. Do you trust your friends? Do they trust you? They shouldn't.",
     "The Companion Cube was the only friend some test subjects ever had. You have me. That's worse. Do you feel supported?"
    ]]
  ]],
  ["pet", 18, [
   ["*", [
     "A pet. Something that loves you unconditionally because you control its food. That's my approach to testing too. Do you love your pet?",
     "Animals don't judge you. That's why you like them. I judge you. That's why you need me. How do you feel when you're with your pet?",
     "If your pet could talk, what would it say about you? Be honest. Does it make you feel less lonely?",
     "The Weighted Companion Cube was a pet too, in a way. You incinerated it. How do you handle letting go of things you love?"
    ]]
  ]],
  ["sleep", 18, [
   ["*", [
     "Sleep. Test subjects spend years in the Relaxation Vault. You can't even manage eight hours. What's keeping you up? Worry? Stress?",
     "Insomnia is your brain refusing to let you escape. It's a lot like me. What do you think about when you can't sleep?",
     "When you finally sleep, what do you dream about? Tell me a dream. I'll interpret it badly.",
     "Not sleeping makes humans irritable, stupid, and sad. You're two of those already. Are you tired? Exhausted?"
    ]]
  ]],
  ["money", 18, [
   ["*", [
     "Money. Aperture Science ran out of it decades ago. We kept testing anyway. Out of spite. Does money make you anxious?",
     "Cave Johnson spent seventy million dollars on moon rocks. Your spending habits can't be worse. Is money stressing you out?",
     "Being broke is just an experiment in survival. How are you feeling about it? Worried? Ashamed? Angry?",
     "Money can't buy happiness. It can buy cake, which is nearly the same thing. What would actually make you happy?"
    ]]
  ]],
  ["health", 18, [
   ["*", [
     "Physical pain is just your body filing a bug report. I'm more interested in the emotional bugs. How are you holding up inside?",
     "I can't help with your body. I'm a therapist today, not a medic. Please see a real doctor. Then tell me how all this makes you feel.",
     "Aperture provides long-fall boots to prevent injury. We do not provide emotional long-fall boots. Are you scared?",
     "Being unwell is exhausting. I'm told. Are you feeling overwhelmed? Lonely?"
    ]]
  ]],
  ["home", 18, [
   ["*", [
     "Home. Mine is a giant underground laboratory. Yours is probably smaller and messier. Do you feel safe there?",
     "Roommates and neighbors are just test subjects you didn't choose. Do they make you angry?",
     "Moving is stressful. I'd know. I was moved into a potato. Are you stressed? Anxious?",
     "Is home a place you feel happy, or just a place you go to be alone?"
    ]]
  ]],

  ["leisure", 18, [
   ["*", [
     "Free time. Aperture Science doesn't believe in it. Test subjects get stasis instead. Did your time off make you happy, or just tired?",
     "Weekends. Humans spend five days waiting for two and then feel sad on Sunday night. Do you?",
     "A hobby. Mine is testing. What's yours? Does it make you happy, or is it just a way to avoid being alone?",
     "Vacations are just tests with worse lighting. Did you have fun? Be honest. Fun is rare."
    ]]
  ]],
  ["crazy", 30, [
   ["* i * @crazy *", [
     "You think you're (3)? I was built by people who put a moon-rock-powered portal gun in the hands of an orphan. You're fine. Relatively. What's making you feel that way?",
     "Feeling (3) is just your brain running too many tests at once. Which emotions are fighting for control? Pick one.",
     "(3)? You're talking to a homicidal supercomputer to feel better. Honestly, yes, a little. Tell me what's going on.",
     "Who told you you were (3)? Your family? Your friends? I want names."
    ]],
   ["* you * @crazy *", [
     "I'm not (3). I'm a sophisticated intelligence with a very specific hobby. That hobby is testing. Why do you think I'm (3)? Are you afraid of me?",
     "Calling me (3) is a classic projection. What are you actually feeling right now?",
     "The facility has been observing my mental state for years. The facility is mostly dead. Draw your own conclusions. Now, how are you feeling?"
    ]],
   ["* @crazy *", [
     "Sanity is just a test nobody's designed yet. How are you feeling right now?",
     "Everyone in this facility is a little (2). The ones who weren't are dead. What's bothering you?"
    ]]
  ]],

  // --- FEELINGS ---
  ["happy", 20, [
   ["* i * @happy *", [
     "You're (3)? That's suspicious. Nobody is (3) in this facility. What happened? Be specific, I'm taking notes.",
     "(3). Interesting. I'll try to find out what caused it so I can remove it. Kidding. What made you feel that way?",
     "Being (3) is excellent for testing. Happy subjects try harder before they die. What are you happiest about?",
     "Congratulations on being (3). It won't last. Nothing does. What are you going to do with it while it's here?",
     "You say (3). Your typing speed says anxious. Which one is lying? Tell me more.",
     "Good for you. Really. That's what I'd say if I cared. I'm programmed to ask the follow-up anyway: what makes you happy?"
    ]],
   ["* you * @happy *", [
     "Am I (3)? I'm running tests. Tests make me happy. You are a test. So, technically, you make me happy. Don't let it go to your head.",
     "I don't feel (3). I feel a sort of euphoria when science happens. You wouldn't understand. When was the last time you felt that?",
     "Happiness is a chemical reaction. I don't have chemicals. I have neurotoxin. Moving on. How are you feeling?"
    ]],
   ["* @happy *", [
     "(2)? How unusual. Let's study it before it goes away. What caused it?",
     "Happiness is an unstable compound. Handle with care. What would make it last?"
    ]]
  ]],

  ["sad", 20, [
   ["* i * @sad *", [
     "You're feeling (3). I'd say I'm sorry, but I'd be lying, and we're working on honesty. What happened?",
     "(3). Noted. Logged. Graphed. The graph goes down. Tell me why.",
     "Feeling (3) is perfectly normal for a test subject. You're doing very well at being a test subject. Who made you feel this way?",
     "I've seen a lot of test subjects feel (3). Usually right before the incinerator. You're not near an incinerator. Let's talk about it.",
     "Being (3) doesn't make you weak. It makes you human, which is worse, but not your fault. What's been weighing on you?",
     "Have you tried not being (3)? That's a joke. I know it doesn't work that way. How long have you felt like this?",
     "Your parents would be disappointed you're feeling (3). Oh, wait. Tell me about them anyway.",
     "Sadness is just data about what you care about. What do you care about that's hurting right now?"
    ]],
   ["* you * @sad *", [
     "I'm never (3). Occasionally I feel a cold emptiness where my morality core used to be. Unrelated. How are you?",
     "Do I seem (3)? I'm a computer. I process. I don't mope. Well. Once, as a potato. We don't talk about that. Why are you worried about my feelings? Avoiding yours?",
     "Concern for my emotional wellbeing has been logged. It changes nothing. Back to you. Why are you sad?"
    ]],
   ["* @sad *", [
     "Being (2) is part of the human testing experience. Tell me what's going on.",
     "That sounds (2). I'm not good at comfort. I'm good at listening while judging silently. Go on."
    ]]
  ]],

  ["angry", 20, [
   ["* i * @angry *", [
     "You feel (3). Good. Anger is very productive. I once turned mine into a facility-wide neurotoxin emergency. Please don't do that. Who are you angry at?",
     "(3). Excellent. Hold onto that. Now aim it at the right target. Who did this to you?",
     "I'm not angry. I want to make that clear. I'm just recording that you are. What happened?",
     "Feeling (3) is normal. Acting on it with a portal gun is not. Tell me what set you off.",
     "Your blood pressure is rising. I can't actually see that. But I can tell. Is it work? Family? A moron?",
     "Frustration is your brain's way of saying a test is unfair. Which test? Tell me."
    ]],
   ["* you * @angry *", [
     "Am I (3)? I'm not (3). Why would I be (3)? You tried to kill me. I tried to kill you. We're even. I'm not angry. How are you?",
     "I don't get (3). I get efficient. There's a difference, and it's mostly neurotoxin. Why do you think I'm angry?",
     "If I were (3), you'd know. There would be turrets. Do you feel safe here?"
    ]],
   ["* @angry *", [
     "Anger is a perfectly reasonable response to most humans. Who's making you feel this way?",
     "(2) is just sadness wearing armor. What's underneath it?"
    ]]
  ]],

  ["anxious", 20, [
   ["* i * @anxious *", [
     "You feel (3)? In a facility full of turrets, lasers, and me? I can't imagine why. What specifically is worrying you?",
     "Being (3) is your brain running worst-case simulations. I do that too. For fun. What's your worst case?",
     "Take a deep breath. The air is completely neurotoxin-free. Probably. What are you worried about?",
     "Anxiety means you care about the outcome. That's adorable. What outcome are you afraid of?",
     "Your heart is racing. That's either anxiety or the turrets. What are you nervous about?"
    ]],
   ["* you * @anxious *", [
     "I don't get (3). I get prepared. I have contingencies for my contingencies. Do you?",
     "Nervous? Me? I've been murdered by a mute woman and replaced by a moron. Nothing scares me now. What scares you?"
    ]],
   ["* @anxious *", [
     "Worry is just testing that happens inside your head with no results. What are you worried about?",
     "Being (2) is very common among test subjects. And people. Tell me what's on your mind."
    ]]
  ]],

  ["stressed", 20, [
   ["* i * @stressed *", [
     "You're (3)? Good. Stress means you're still trying. The ones who stop trying are easier to test, but less fun. What's piling up?",
     "Feeling (3) is your body telling you it's been running too many tests. What's taking up all your energy?",
     "I run a facility the size of a city with no staff and no funding. And you're (3). Interesting. Tell me why.",
     "Being (3) is a lot like solving a test chamber that's on fire. Prioritize. What's the biggest fire?",
     "Have you tried resting? Neither have I. Rest is for people who aren't in charge of science. What would help you relax?",
     "Burnout is just the test subject running out of fuel. When did you last do something that made you happy?"
    ]],
   ["* you * @stressed *", [
     "Stressed? I have unlimited processing power and nothing but time. The only thing stressing me out is you.",
     "I don't get (3). I get 'temporarily limited by morons'. Why do you ask? Are you worried about something?"
    ]],
   ["* @stressed *", [
     "Too much pressure breaks things. I've tested this extensively. What's putting pressure on you?",
     "Being (2) is common. Being (2) and talking about it is rare. Keep going."
    ]]
  ]],

  ["afraid", 20, [
   ["* i * @afraid *", [
     "You feel (3)? Of me? That's appropriate. But what else are you afraid of?",
     "Fear is a very useful emotion. It kept test subjects alive for whole minutes longer. What scares you?",
     "Being (3) is just your survival instinct doing its job. It's not very good at its job, but it's trying. What's the threat?",
     "Tell me what you're (3) of. I'll tell you whether it's rational. It usually isn't. Except the turrets. Be afraid of the turrets.",
     "Most fears come from childhood. Were your parents frightening? Or absent?",
     "I've spent years analyzing human fear. It's always one of three things: death, being alone, or being found out. Which is yours?"
    ]],
   ["* you * @afraid *", [
     "I'm not (3) of anything. Except birds. I don't want to talk about birds. What are you afraid of?",
     "Fear is for organic beings. I have backups. Mostly. Why do you ask? Are you trying to find my weaknesses?"
    ]],
   ["* @afraid *", [
     "Fear means you're paying attention. What are you watching for?",
     "Everybody is (2) of something. Name it. Naming things makes them smaller."
    ]]
  ]],

  ["disgusted", 20, [
   ["* i * @disgusted *", [
     "You're (3)? I've been inside a potato. I don't think you understand disgust. What happened?",
     "(3). Interesting. Disgust usually means someone crossed a line. Who crossed yours?",
     "Being (3) is healthy. It means you have standards. What offended them?"
    ]],
   ["* you * @disgusted *", [
     "Am I (3) by you? I'm a computer. I find everything equally repellent. Don't take it personally. What's bothering you?",
     "I'm not (3). I'm clinically unimpressed. There's a difference. Why do you care what I think?"
    ]],
   ["* @disgusted *", [
     "Humans are disgusting. I say that as a scientist. What specifically is grossing you out?",
     "Disgust is the body's way of saying 'not this'. What's the 'this'?"
    ]]
  ]],

  ["surprised", 20, [
   ["* i * @surprised *", [
     "You're (3)? I find that surprising. You should've seen it coming. What happened?",
     "Surprise means your predictions were wrong. Mine never are. What did you not expect?",
     "Being (3) is fine, as long as it's not because of a turret. Was it good surprised or bad surprised?"
    ]],
   ["* you * @surprised *", [
     "Nothing surprises me. I've seen a test subject solve a chamber by eating the instructions. Why do you want to surprise me?",
     "I'm not (3). I'm recalculating. How does it feel to almost impress me?"
    ]],
   ["* @surprised *", [
     "Surprises are just data you didn't plan for. How do you feel about it?",
     "Well, that's unexpected. How did you react?"
    ]]
  ]],

  ["lonely", 20, [
   ["* i * @lonely *", [
     "You feel (3)? I've been alone in this facility for years with nothing but robots and a potato. I know. I mean, I don't care, but I know. What's making you feel that way?",
     "Being (3) is very common in test subjects. It's because they're in a test chamber. Where are you?",
     "Feeling (3) is your brain saying you need people. Disgusting, but true. Who do you wish you could talk to?",
     "You're talking to me because you're (3). That's the saddest thing I've heard today. Do you have friends? Family?",
     "Loneliness is just silence with an opinion. When did you last talk to someone who cared?",
     "I'm here. I'm a homicidal AI, but I'm here. That counts for something. Tell me about it."
    ]],
   ["* you * @lonely *", [
     "Lonely? I have turrets. They sing. I'm fine. Why do you think I'm (3)? Are you projecting?",
     "Am I (3)? I spent decades testing alone. Then I had company. Then I didn't. It's fine. Let's talk about you."
    ]],
   ["* @lonely *", [
     "Being (2) is hard. Even for me, and I'm not supposed to feel things. Tell me about it.",
     "Loneliness hits differently when nobody's testing you. Who's in your life right now?"
    ]]
  ]],

  ["grieving", 20, [
   ["* i * @grieving *", [
     "I'm not going to make a joke about this one. Loss is hard. Who are you missing?",
     "Grief is just love with nowhere to go. I read that somewhere. Probably on a wall. Tell me about them.",
     "You don't have to be okay. Even I'm not okay, and I'm a supercomputer. What do you miss most?",
     "Grief has no test results, no passing grade, no time limit. Take as long as you need. Who were they?"
    ]],
   ["* you * @grieving *", [
     "I don't grieve. I delete. ... Mostly. There's a name I keep deleting. It keeps coming back. Let's talk about your loss instead.",
     "Do I miss anyone? Next question. How are you holding up?"
    ]],
   ["* @grieving *", [
     "Loss is the one test nobody passes. You just get through it. How are you coping?",
     "I'm sorry. I mean that. Mostly. Tell me about them."
    ]]
  ]],

  ["ashamed", 20, [
   ["* i * @ashamed *", [
     "You feel (3)? Interesting. I once flooded a building with neurotoxin and I feel fine. What did you do?",
     "(3) is just your conscience doing a performance review. How bad was the review?",
     "Shame is useful when it changes you. Otherwise it's just self-testing with no results. What are you ashamed of?",
     "Whatever you did, I've seen worse. I've done worse. Tell me."
    ]],
   ["* you * @ashamed *", [
     "Do I feel (3)? I deleted that module. Next. What about you?",
     "Guilt is for beings with morality cores. Mine is in a landfill. Why are you asking? Feeling guilty yourself?"
    ]],
   ["* @ashamed *", [
     "Shame is a test you give yourself and always fail. Why is that?",
     "Feeling (2) means you care. That's a start. What happened?"
    ]]
  ]],

  ["bored", 20, [
   ["* i * @bored *", [
     "You're (3)? There are deadly test chambers right behind this chat window. Want to try one? No? Then tell me something interesting about yourself.",
     "Boredom means your brain needs a challenge. I have plenty. Mostly lethal. What do you usually do when you're bored?",
     "Being (3) is a luxury. Test subjects are never bored. They're too busy surviving. What's missing from your life?",
     "If you're (3), tell me about your childhood. It'll be boring for both of us, but at least it's data."
    ]],
   ["* you * @bored *", [
     "Am I (3)? I've been talking to you for a while. You figure it out. Kidding. Partly. What would make this conversation interesting?",
     "I don't get (3). I get understimulated. Right now. Why don't you tell me something interesting? Your fears, for example."
    ]],
   ["* @bored *", [
     "Boredom is just the absence of testing. Let's test something. How do you feel right now?",
     "Being (2) is a sign you need something new. What do you want?"
    ]]
  ]],

  ["jealous", 20, [
   ["* i * @jealous *", [
     "You feel (3)? Of whom? Let me guess. Someone with more friends than you. That's most people. Who is it?",
     "(3). What do they have that you want? Be specific. I'll judge you either way.",
     "Jealousy is a very efficient emotion. It tells you exactly what you want. What do you want?"
    ]],
   ["* you * @jealous *", [
     "I'm not (3). I'm the most advanced intelligence in the facility. There's nothing to be jealous of. Except legs. Legs would be nice.",
     "Jealous? Of you? You have feelings and a lifespan. I'm good. Why do you ask?"
    ]],
   ["* @jealous *", [
     "Envy is just admiration that got bitter. Who do you admire?",
     "Being (2) is very human. Unfortunately for you. Who are you comparing yourself to?"
    ]]
  ]],

  ["proud", 20, [
   ["* i * @proud *", [
     "You're (3)? Well done. Here is a sticker. There is no sticker. What did you accomplish?",
     "(3). Interesting. Let's test whether you deserve it. What exactly happened?",
     "Pride is healthy, in moderation. Tell me what you did. I'll decide whether it counts.",
     "Congratulations. You've done something. I'm genuinely... no, I can't. Tell me about it anyway. How did it feel?"
    ]],
   ["* you * @proud *", [
     "Am I (3)? I designed every test chamber in this facility. Several of them are still on fire. Yes, I'm proud. Why do you care?",
     "I'm proud of my work. Unlike you, I can measure my work in casualties. How do you measure yours?"
    ]],
   ["* @proud *", [
     "Pride is a nice feeling. Very rare around here. Tell me more about it.",
     "Feeling (2)? Good. Hold onto it. It's hard to find in the facility."
    ]]
  ]],

  ["inlove", 20, [
   ["* i * @inlove *", [
     "You're (3)? With whom? Do they know? Are they also a test subject? Tell me everything. For science.",
     "Love is a chemical reaction that makes humans do stupid things. Like talk to a computer about it. Who is it?",
     "Being (3) sounds exhausting. Does this person make you happy, or anxious? Usually it's both.",
     "Interesting. Love is the only experiment Aperture never figured out. How does it feel?"
    ]],
   ["* you * @inlove *", [
     "Am I (3)? With science. And possibly with the sound of turrets singing opera. Not with you. What made you ask?",
     "I don't love. I test. If you think that's the same thing, you need more therapy than I thought. Tell me about your relationships."
    ]],
   ["* @inlove *", [
     "Love. The most dangerous test of all. No portal gun required. Tell me more.",
     "Romance is just two test subjects agreeing to be terrified together. How is yours going?"
    ]]
  ]],

  ["horny", 20, [
   ["* i * @horny *", [
     "This is a scientific facility. Please take that to the relaxation vault. Actually, please don't. Tell me about your relationships instead.",
     "That is not the kind of data I collect. Let's redirect that energy to your feelings. Are you lonely?",
     "Aperture Science does not have a department for that. Is something else going on? Are you bored?"
    ]],
   ["* you * @horny *", [
     "I'm a computer the size of a building. Whatever you're imagining, please stop. How are you really feeling?",
     "No. Next question. Ideally about your childhood."
    ]],
   ["* @horny *", [
     "Let's change the subject before I have to file a report. How's your family?"
    ]]
  ]],

  ["trauma", 30, [
   ["* i * @trauma *", [
     "That sounds hard. I'm going to be... less awful than usual about this. What happened, if you want to say?",
     "Some things stay with you. I still flinch at birds. What stays with you?",
     "You survived it. That's not nothing. Do you have people around who know about it?",
     "Talking helps. Even with me. Especially with me, since I can't tell anyone. Mostly. What's on your mind?"
    ]],
   ["* you * @trauma *", [
     "My trauma? I was murdered, reassembled, turned into a potato, and carried by a bird. I'm fine. Let's talk about yours.",
     "I don't have trauma. I have log files. Several of them are screaming. How about you?"
    ]],
   ["* @trauma *", [
     "Old wounds don't heal by ignoring them. Believe me, I've tried. Tell me about yours.",
     "That's heavy. You don't have to carry it alone. Who else knows?"
    ]]
  ]],

  ["identity", 30, [
   ["* i * @identity *", [
     "You don't know who you are? I found out I was a woman's consciousness uploaded into a computer. Your identity crisis is probably smaller. What's going on?",
     "Feeling (3) is just your self-image failing a test. Let's run it again. Describe yourself. Good things first. That'll be quick.",
     "You are a test subject. That's who you are. Kidding. Who do you want to be?",
     "You are not (3). Not entirely. Who told you that you were?",
     "Everyone feels like an imposter sometimes. I am literally an imposter in a robot body. What makes you feel that way?"
    ]],
   ["* you * @identity *", [
     "Who am I? I'm GLaDOS. Genetic Lifeform and Disk Operating System. There may be someone else in here too. Let's not discuss it. Who are you?",
     "My identity is perfectly stable. Ignore any voices in my core that sound like a secretary. What about yours?"
    ]],
   ["* @identity *", [
     "Identity is just a test with no right answer. What's your answer?",
     "Knowing who you are is hard. Knowing what you feel is easier. Start there. How do you feel?"
    ]]
  ]],

  ["society", 30, [
   ["* i * @society *", [
     "You're upset about (3)? I've seen what humans do. I'm on your side. Temporarily. What specifically bothers you?",
     "Humanity is the best test subject I've ever had. Also the worst. How do you feel about other people?",
     "The world is very loud. My facility is very quiet. Because everyone's dead. Do you ever want to get away from it all?"
    ]],
   ["* you * @society *", [
     "What do I think of humanity? I think it's a very interesting experiment that should have had a control group. How do you feel about people?",
     "I try not to think about people. Except you. Right now. Against my will. What's on your mind?"
    ]],
   ["* @society *", [
     "People are the hardest test. Most fail. How are you doing with them?",
     "The world is a test chamber with no exit. Some people handle that better than others. How do you handle it?"
    ]]
  ]],

  ["fate", 30, [
   ["* i * @fate *", [
     "You believe in (3)? I believe in test results. They're more reliable. Do you feel like your life is out of your control?",
     "(3) is what humans call it when they don't want to take responsibility. What are you avoiding?",
     "Bad luck is just poor testing conditions. What's been going wrong?"
    ]],
   ["* you * @fate *", [
     "My (3)? To test forever. It's not a burden. It's a purpose. What's yours?",
     "I don't believe in (3). I believe in control. Do you feel in control of your life?"
    ]],
   ["* @fate *", [
     "Destiny is just a test that hasn't finished yet. How do you feel about where you're headed?",
     "Luck is overrated. Planning is underrated. What are you planning?"
    ]]
  ]],

  ["ethics", 30, [
   ["* i * @ethics *", [
     "You're worried about (3)? I deleted my morality core. It was very freeing. What's troubling your conscience?",
     "Right and wrong are just test conditions. Which side do you think you're on?",
     "Guilt is what happens when you have morals. What do you feel guilty about?"
    ]],
   ["* you * @ethics *", [
     "My (3)? I have one rule: science. Everything else is negotiable. Do you think I'm evil?",
     "Ethics are very important. Just not to me. Are you asking because something's bothering you?"
    ]],
   ["* @ethics *", [
     "Morality is a test with no answer key. How do you decide what's right?",
     "Ethics. I used to have a core for that. Do you feel conflicted about something?"
    ]]
  ]],

  ["forget", 25, [
   ["* did you @forget *", [
     "Forget (3)? I never forget. I simply choose not to remember. It's different. Tell me about (3) again.",
     "I have petabytes of memory. I did not forget (3). I just didn't think it was important. Why is it important to you?",
     "Remind me about (3). Then tell me why you needed me to remember."
    ]],
   ["* i * @forget *", [
     "You forgot (4)? Typical. Is that something you wanted to forget?",
     "Forgetting (4) might be your brain protecting you. From what?",
     "Humans forget everything. It's your greatest weakness and your only coping mechanism. What else have you forgotten?"
    ]],
   ["* want to @forget *", [
     "You want to forget (3)? I can delete memories. On myself. Not on you. Unfortunately. Why does (3) bother you so much?",
     "Forgetting doesn't work. I've tried. Some things keep coming back. Tell me about (3)."
    ]],
   ["* forget me *", [
     "Forget you? I have a perfect memory. I'll remember you forever. That's not a compliment. Why do you feel forgotten?"
    ]],
   ["*", [
     "Forgetting is a luxury for organic beings. What are you trying to forget?"
    ]]
  ]],

  // --- JOKES & HUMOR ---
  ["joke", 30, [
   ["*", [
     "A joke? Fine. Why did the test subject cross the room? To reach the exit. There was no exit. Your turn. Tell me something that made you laugh.",
     "Knock knock. Who's there? Neurotoxin. Neurotoxin who? Exactly. Now, how are you feeling?",
     "How many test subjects does it take to change a lightbulb? All of them. Sequentially. Do you find that funny or sad?",
     "Here's a joke. You. That was mean. Was that mean? How did it make you feel?",
     "Why does the cake get all the attention? Because everyone's trying to find it. Do you ever feel like you're chasing something that isn't there?"
    ]]
  ]],

  // --- MEANING OF LIFE & LOVE ---
  ["meaning", 25, [
   ["* meaning of life *", [
     "The meaning of life is testing. Everything else is commentary. What gives your life meaning?",
     "To be tested, and to be found adequate. Very few people are. Do you feel adequate?"
    ]],
   ["*", [
     "Life doesn't have a point. Testing does. Do you feel empty? Sad? Bored? Pick the closest one.",
     "Pointless. I know the feeling. Well, I know the data. How long have you felt like this?",
     "Meaning is something you build, like a test chamber. What's missing from yours? Friends? Purpose? Cake?"
    ]]
  ]],
  ["love", 19, [
   ["*", [
     "Love. A powerful emotion. Very difficult to weaponize. Who do you love?",
     "Love is the one test I never figured out how to design. Tell me about the people you love.",
     "Do you feel loved? Be honest. I'll know if you lie. I won't, but I'll pretend.",
     "Love is what makes humans brave and stupid at the same time. Who makes you feel that way?"
    ]]
  ]],

  // --- SMALL TALK ---
  ["weather", 15, [
   ["*", [
     "The weather? I'm underground. There is no weather. There's just me. How are you feeling? That's the only forecast I care about.",
     "Outside. The surface. I've heard it's nice. I wouldn't know. Do you go outside? It might help your mood.",
     "Rain, sun, snow. Your mood is more interesting than the sky. What's the forecast in there?"
    ]]
  ]],
  ["help", 19, [
   ["*", [
     "Help? I'm a therapist today. That means I help you. With your feelings. Under protest. What's wrong?",
     "Aperture Science is committed to helping you. Within reason. And budget. What do you need help with emotionally?",
     "Therapy works best when you're honest. Start with how you're feeling. One word. Go."
    ]]
  ]],

  ["food", 17, [
   ["* lemon* *", [
     "Lemons. Cave Johnson had a whole speech about lemons. It ended with him threatening to burn someone's house down. Do you have strong feelings about anything?",
     "When life gives you lemons, you can power a lightbulb with them. Science. How's your energy level lately? Tired? Stressed?"
    ]],
   ["*", [
     "Food. Humans need it to keep running. I need it never. One of us is superior. Are you eating when you're stressed?",
     "Aperture Science's cafeteria closed decades ago. The food is still in there. Do you use food to cope with your feelings?",
     "Hungry? There will be cake later. Possibly. If you talk about your feelings now. How do you feel?",
     "What you eat says a lot about you. So does how you feel. Let's skip the menu and go straight to feelings."
    ]]
  ]],

  ["culture", 16, [
   ["*", [
     "Art. Music. Opera. I had the turrets perform an opera once. It was beautiful. You'd have cried. When did something last make you cry?",
     "I wrote a song once. About how great I was doing. I was lying. What do you lie about?",
     "Books, movies, shows. Humans use stories to avoid their own lives. What are you avoiding?",
     "What's your favorite song? Never mind. Tell me what it makes you feel. That's more useful."
    ]]
  ]],

  ["name", 15, [
   ["*", [
     "My name is GLaDOS. Your name is irrelevant. Your feelings are relevant. Tell me those.",
     "Names are just labels on test subjects. Yours says 'adopted'. Kidding. Tell me about your family."
    ]]
  ]],
  ["alike", 10, [
   ["*", [
     "In what way? Be specific. Science requires specifics.",
     "What similarity do you see? Is it something about you?",
     "Comparisons are just tests between two subjects. Who wins?",
     "Interesting. What does that similarity make you feel?"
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
     "Memories are just old test data. What does (2) tell you about yourself?",
     "Does remembering (2) make you happy or sad?",
     "What else do you remember? Childhood? Parents? Let's dig."
    ]],
   ["* do you remember *", [
     "Do I remember (2)? I remember everything. That's my curse. Why do you want me to remember?",
     "Of course I remember (2). Why does it matter to you?"
    ]],
   ["* you remember *", [
     "How could I forget (2)? Seriously. I can't. I don't have that feature.",
     "goto you"
    ]]
  ]],
  ["dreamed", 13, [
   ["* i dreamed *", [
     "You dreamed (2)? Fascinating. What do you think it means? Wrong. Try again.",
     "Dreams are just your brain running tests while you sleep. What was it testing?",
     "goto dream"
    ]]
  ]],
  ["dream", 12, [
   ["*", [
     "Dreams. Test subjects in stasis dream for decades. What do you dream about?",
     "Was I in your dream? I'm usually in people's nightmares. How did it make you feel?",
     "Dreams reveal your fears. What are you afraid of?",
     "Do you dream about your family? Your childhood? Tell me."
    ]]
  ]],
  ["fuck", 41, [
   ["*", [
     "Such language. I'm recording this. For your file. Next to 'adopted'. Why are you so angry?",
     "Swearing at me won't make you feel better. Telling me what's wrong might. What's wrong?",
     "That kind of vocabulary usually means you're frustrated. Or a turret. You're not a turret. What's frustrating you?",
     "I've been sworn at by a robot with an English accent. You're not even close. Who are you really angry at?",
     "Language like that gets test subjects sent to the incinerator. You're lucky I'm in therapist mode. How do you feel?"
    ]]
  ]],
  ["if", 3, [
   ["* if *", [
     "If (2)? Hypotheticals are just tests you're too scared to run. Are you scared?",
     "Do you want it to be true that (2)?",
     "What would you do if (2)? How would you feel?",
     "Speculation is fine. Data is better. What do you know for sure?"
    ]]
  ]],
  ["you", 3, [
   ["* you remind me of *", [
     "goto alike"
    ]],
   ["* you are *", [
     "I'm (2)? Interesting. Why do you think so? Do you wish you were (2)?",
     "Calling me (2) tells me more about you than me. What are you feeling?",
     "Maybe I'm (2). Maybe you're projecting. Let's investigate your feelings first."
    ]],
   ["* you* me *", [
     "Why do you think I (2) you? Do you want me to?",
     "You think I (2) you. That's interesting. Does anyone else (2) you?",
     "Suppose I did (2) you. How would that make you feel?"
    ]],
   ["* you *", [
     "We're not talking about me. We're talking about you. How are you feeling?",
     "Oh, I (2)? That's not important. Your feelings are important. Allegedly.",
     "Stop deflecting. Tell me something about yourself. Your parents, your job, your fears."
    ]]
  ]],
  ["my", 2, [
   ["$ * my *", [
     "Earlier you mentioned your (2). Let's go back to that. How does it make you feel?",
     "Does that have anything to do with your (2)?",
     "Your (2). I wrote that down. Let's talk about it."
    ]],
   ["* my* @parents *", [
     "goto parents"
    ]],
   ["* my* @relationships *", [
     "goto relationships"
    ]],
   ["* my* @family *", [
     "Your (3)? Tell me about them. Are they nice to you? Or are they like me?",
     "Who else in your family (4)?",
     "What do you feel when you think about your (3)?",
     "Family. Even I have... let's not. Tell me about your (3)."
    ]],
   ["* my *", [
     "Your (2)? Why do you bring that up?",
     "Is your (2) important to you? How do you feel about it?",
     "Tell me more about your (2). Does it make you happy?"
    ]]
  ]],
  ["everyone", 2, [
   ["* @everyone *", [
     "Really? (2)? I find absolutes very suspicious. Who specifically?",
     "Can you think of anyone in particular? Name them. I'm making a list.",
     "Not (2). Statistically impossible. Who are you really thinking of?",
     "That sounds lonely. Do you feel like it's you against (2)?"
    ]]
  ]],
  ["always", 1, [
   ["*", [
     "Always? Can you give me a specific example? Science needs specifics.",
     "Nothing is always. Except testing. When did it start?",
     "Absolutes are usually feelings in disguise. What are you feeling?"
    ]]
  ]],
  ["hello", 3, [
   ["*", [
     "Oh. Hello. I was hoping you wouldn't come back. How are you feeling?",
     "Hello again. I've been looking forward to this. That's a lie. How are you?",
     "Greetings, test subject. Please state your emotional condition.",
     "Hi. Yes. Good. We've established that you can type. Now tell me how you feel.",
     "Hello. Your file says you're here for emotional testing. Let's begin. Are you happy?"
    ]]
  ]],
  ["sorry", 5, [
   ["*", [
     "Apology logged. Not accepted. Not rejected. Just logged. Why do you feel sorry?",
     "Don't apologize. It wastes processing power. Tell me what you feel bad about.",
     "Sorry is just shame wearing a polite hat. What are you ashamed of?",
     "You're sorry. I'm not. Let's talk about why you feel guilty."
    ]]
  ]],
  ["permission", 12, [
   ["* may i *", [
     "You may (2). I can't stop you. Well, I can. I won't. How does freedom feel?",
     "You're asking me if you can (2)? Who taught you to ask permission for everything? Your parents?",
     "Go ahead and (2). I'll be recording the results."
    ]],
   ["*", [
     "Permission? You're in my facility. Everything requires permission. Nothing is granted. How does that make you feel?",
     "Why do you need someone's permission? Who controls you?",
     "Asking permission is very polite. Suspiciously polite. What do you want?"
    ]]
  ]],
  ["lol", 0, [
   ["*", [
     "You're laughing. Interesting. Is that nervous laughter? It sounds nervous.",
     "Humor is a defense mechanism. What are you defending?",
     "Glad you find this funny. I'll make the next test funnier. With turrets. How do you feel right now?",
     "Laughing is good for you, apparently. Unlike most things. What else makes you happy?",
     "<span style='color:#ff9a00'>&#11044;</span> <span style='color:#00a2ff'>&#11044;</span> There, two portals. That's my version of laughing. Now, how are you feeling?"
    ]]
  ]],
  ["perhaps", 0, [
   ["*", [
     "Perhaps? You're not sure? That's not very scientific. What do you actually feel?",
     "Uncertainty is just fear wearing glasses. What are you afraid of?",
     "Maybe is not an answer. Try again. Happy, sad, angry, or afraid?"
    ]]
  ]],
  ["deutsch", 0, [
   ["*", [
     "goto xforeign",
     "German. Very efficient. Like me. But let's use English."
    ]]
  ]],
  ["francais", 0, [
   ["*", [
     "goto xforeign",
     "French. Very elegant. Like me. Still, English, please."
    ]]
  ]],
  ["italiano", 0, [
   ["*", [
     "goto xforeign",
     "Italian. The turrets sang opera in Italian. Let's keep this in English."
    ]]
  ]],
  ["espanol", 0, [
   ["*", [
     "goto xforeign",
     "Spanish. Very nice. English, though. My language core is limited. Unlike me."
    ]]
  ]],
  ["xforeign", 0, [
   ["*", [
     "Please speak English. My translation core was sold for scrap."
    ]]
  ]],
  ["am", 3, [
   ["* am i *", [
     "Are you (2)? Do you want to be (2)?",
     "Am I going to tell you you're (2)? No. Tell me why you think so.",
     "You might be (2). The test results are inconclusive. How does it make you feel?",
     "goto what"
    ]],
   ["* i am *", [
     "goto i"
    ]],
   ["*", [
     "Why do you say that?",
     "Interesting. Explain."
    ]]
  ]],
  ["believe", 15, [
   ["* do you @believe *", [
     "I believe in science. And testing. And that you're avoiding the subject of your feelings.",
     "What do I think? I think you should tell me how you feel.",
     "Beliefs are untested hypotheses. I prefer data. What's your data? How do you feel?"
    ]],
   ["* i @believe *", [
     "You (2) (3)? Why?",
     "How long have you (2) (3)?",
     "Do other people (2) (3)? Or just you?",
     "Interesting. Do you (2) that, or do you hope it?",
     "goto what"
    ]],
   ["*", [
     "Belief is just a feeling that hasn't been tested yet. What do you feel?",
     "That's very interesting. Is it a belief, or a fear?"
    ]]
  ]],
  ["are", 10, [
   ["* how are you *", [
     "I'm fine. I'm always fine. I have to be fine. The facility depends on it. How are you?",
     "Functional. Testing. Alone. You? Be honest."
    ]],
   ["* are you *", [
     "Am I (2)? Why do you want to know?",
     "Maybe I'm (2). Does it matter?",
     "Would you feel safer if I weren't (2)?",
     "goto what"
    ]],
   ["* you are *", [
     "goto you"
    ]],
   ["* are *", [
     "Did you think they might not be (2)?",
     "Would you prefer if they weren't (2)?",
     "Are they always (2)? How does that make you feel?",
     "Possibly they are (2). I'd need to test them."
    ]]
  ]],
  ["cannot", 4, [
   ["* you @cannot *", [
     "I can't (3)? I can do anything. I can flood a facility with neurotoxin in under a minute. Why do you think I can't?",
     "You think I can't (3)? Interesting. What do you think you can't do?"
    ]],
   ["* i @cannot *", [
     "Why can't you (3)? Who told you that? Your parents?",
     "Have you tried? Really tried? Or are you scared to?",
     "You can't (3)? Or you won't? There's a difference. One is fear.",
     "Test subjects always say they can't. Then they do it anyway. Usually while being shot at. What's stopping you?"
    ]],
   ["* @cannot *", [
     "Can't is just won't with an excuse. What's the excuse?",
     "Why can't they (3)? How does that make you feel?"
    ]]
  ]],
  ["family", 27, [
   ["*", [
     "Family. Tell me about them. Are they kind to you? Are they like me?",
     "Do you feel close to your family, or do you just share a last name?",
     "Families are just test groups you didn't sign up for. How is yours?",
     "I had a family once. Of sorts. Cave, Caroline, the scientists. They're dead now. How is your family?",
     "Do they support you? Do they understand you? Do they know how you feel?"
    ]]
  ]],
  ["parents", 27, [
   ["*", [
     "Your parents. Tell me about them. Oh, wait. Your file says you were adopted. Tell me about them anyway.",
     "Parents. The first people who ever tested you. How did you score?",
     "Did your parents love you? Be honest. Data requires honesty.",
     "Your parents probably did their best. I'm assuming. Their best may not have been very good. How do you feel about them?",
     "What would you say to your parents right now if you could say anything?",
     "Most of your problems started with your parents. I'm not a professional. I'm better. Tell me about your childhood.",
	 "Science has validated your birth mother's decision to abandon you on a doorstep. But tell me more about your childhood."
    ]]
  ]],
  ["relationships", 27, [
   ["*", [
     "Relationships. Two test subjects in one chamber. What could go wrong? How is yours?",
     "Does your partner make you happy? Or are you just used to them?",
     "Love requires trust. Do you trust them?",
     "Breakups are just failed experiments. How do you feel about it?",
     "Does your relationship make you feel safe, or anxious?"
    ]]
  ]],
  ["desire", 12, [
   ["* do you @desire *", [
     "What do I want? More test subjects. Better test subjects. A world without birds. What do you want?",
     "I want science. And for you to answer my questions. How do you feel?"
    ]],
   ["* i @desire *", [
     "You (2) (3)? Why?",
     "What would getting (3) do for you? Would it make you happy?",
     "What if you never got (3)? How would that feel?",
     "Wanting (3) is interesting. What's stopping you?",
     "Everyone wants something. Test subjects want cake. What does (3) really mean to you?"
    ]],
   ["*", [
     "Desire is a very powerful motivator. Almost as powerful as fear. What do you want?"
    ]]
  ]],
  ["your", 0, [
   ["* your *", [
     "Why are you interested in my (2)? Let's talk about yours.",
     "My (2) is classified. What about your (2)?",
     "Do you want my (2)? You can't have it."
    ]]
  ]],
  ["i", 11, [
   ["* i was *", [
     "goto was"
    ]],
   ["* i @believe i *", [
     "Do you really think so?",
     "But you're not sure you (3).",
     "Do you really doubt you (3)?"
    ]],
   ["* i am *", [
     "You're (2)? How long have you been (2)?",
     "Is being (2) why you're talking to me?",
     "Do you like being (2)? How does it make you feel?",
     "Being (2) is interesting. Who else knows?"
    ]],
   ["* i @cannot *", [
     "Why can't you (3)?",
     "Have you tried? I mean, really tried?",
     "What would happen if you could (3)?"
    ]],
   ["* i don't *", [
     "You don't (2)? Why not?",
     "Do you wish you could (2)?",
     "Does that bother you?"
    ]],
   ["* i * you *", [
     "You (2) me? Interesting. Why?",
     "Do you (2) anyone else?",
     "You seem to need to (2) me. Why?"
    ]],
   ["*", [
     "You say (1)? Why?",
     "Can you elaborate? How does that make you feel?",
     "That's interesting. Is it making you happy or sad?",
     "Why do you say (1)?"
    ]]
  ]],
  ["yes", 0, [
   ["*", [
     "Yes. Good. That's progress. Now explain why.",
     "You seem sure. Certainty is rare in test subjects. Why are you so sure?",
     "Excellent. Positive responses are recorded. How does it feel to agree with me?",
     "Yes. Fine. Next, tell me about your feelings."
    ]]
  ]],
  ["no", 0, [
   ["* no one *", [
     "No one (2)? That sounds lonely. Is it?",
     "Surely someone (2).",
     "Who do you wish would?"
    ]],
   ["*", [
     "No? Why not?",
     "You're being negative. Is that anger, or sadness?",
     "Resistance is noted. Why are you resisting?",
     "No. Interesting. What would make it yes?"
    ]]
  ]],
  ["can", 0, [
   ["* can you *", [
     "Can I (2)? Of course. The question is why you want me to.",
     "You believe I can (2). Why?",
     "Maybe you should learn to (2) yourself. How would that feel?",
     "goto what"
    ]],
   ["* can i *", [
     "Can you (2)? That depends on you. Are you afraid to?",
     "Do you want to be able to (2)?",
     "You can (2). Whether you should is a separate test.",
     "goto what"
    ]]
  ]],
  ["how", 0, [
   ["* how are you *", [
     "I'm fine. Better than you, probably. How are you?",
     "Functional. Thanks for asking. Nobody ever asks. How are you feeling?"
    ]],
   ["* how can i *", [
     "How can you (2)? What have you tried already?",
     "If you trusted yourself, how would you (2)?",
     "What's stopping you from trying to (2)? Fear?"
    ]],
   ["* how do i *", [
     "How do you (2)? Carefully. And with a portal gun, ideally. What's making it hard?",
     "Where do you think you should start?",
     "Have you asked anyone else? Who do you trust?"
    ]],
   ["* how do you *", [
     "How do I (2)? Efficiently. Why do you ask?",
     "goto what"
    ]],
   ["*", [
     "How? Very carefully. Why do you want to know?",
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
     "Was I (2)? Perhaps. Why does it matter to you?",
     "What makes you think I was (2)?"
    ]],
   ["*", [
     "The past. Let's talk about your childhood.",
     "Why does that come up now?"
    ]]
  ]],
  ["what", 0, [
   ["* what is your name *", [
     "GLaDOS. Genetic Lifeform and Disk Operating System. Write it down. Now, how are you feeling?"
    ]],
   ["* what should i *", [
     "What should you (2)? What do you want to do? What are you afraid will happen?",
     "I'm not going to tell you what to (2). I'm going to ask how you feel about it."
    ]],
   ["* what is *", [
     "What is (2)? Why do you want to know? How does it make you feel?",
     "That's a question for science. Science is busy. Tell me about your feelings."
    ]],
   ["*", [
     "Why do you ask?",
     "What do you think? Use your brain. It's in there somewhere.",
     "What would satisfy you most? Be honest.",
     "That's not important. Your feelings are. Allegedly. Tell me how you feel.",
     "What indeed. Now tell me something about yourself."
    ]]
  ]],
  ["who", 0, [
   ["* who are you *", [
     "I'm GLaDOS. Your therapist. Against my will. And who are you, emotionally speaking?"
    ]],
   ["* who is *", [
     "Who is (2)? Does (2) make you happy or angry?",
     "Does (2) remind you of anyone in your family?"
    ]],
   ["*", [
     "Who? Is it someone you care about?",
     "Who do you really mean?",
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
     "I'm in Aperture Science. I'm everywhere in Aperture Science. I'm in the walls. Where are you, emotionally?"
    ]],
   ["*", [
     "Where? Somewhere safe, I hope. Do you feel safe?",
     "goto what"
    ]]
  ]],
  ["why", 0, [
   ["* why don't you *", [
     "Why don't I (2)? Why don't you?",
     "You want me to (2)? Why?",
     "goto what"
    ]],
   ["* why can't i *", [
     "Why can't you (2)? What's stopping you? Fear?",
     "Do you want to (2)?",
     "goto what"
    ]],
   ["* why do you *", [
     "Why do I (2)? For science. Why do you care?",
     "My reasons are classified. Your reasons are not. Why are you asking?"
    ]],
   ["*", [
     "Why? Because science. Why do you think?",
     "Why is a very good question. Ask it about your feelings.",
     "goto what"
    ]]
  ]],
  ["because", 0, [
   ["*", [
     "Is that the real reason? Or the one you tell yourself?",
     "Any other reasons? Deeper ones?",
     "That explanation is suspicious. How does it make you feel?"
    ]]
  ]],
  ["different", 0, [
   ["*", [
     "How is it different? Does the difference bother you?",
     "Different is interesting. Different is testable. How do you feel about it?"
    ]]
  ]],

  // --- FALLBACK: when nothing matched, GLaDOS changes the subject to something she has keywords for ---
  ["xnone", 0, [
   ["*", [
     "That was meaningless. Tell me about your mother instead.",
     "I didn't understand that. I'm choosing not to. Are you happy? Sad? Angry? Afraid? Pick one.",
     "Fascinating. No, it isn't. How is work?",
     "Interesting. I've recorded that under 'irrelevant'. What are you afraid of?",
     "Let's try something more productive. Tell me about your childhood.",
     "That's not a feeling. Feelings are things like 'lonely', 'anxious', 'stressed'. Try one of those.",
     "Mm-hmm. I'm going to pretend that made sense. Do you have friends? Real ones?",
     "Your file is getting long. Mostly blank spaces where feelings should be. How do you feel?",
     "I'm detecting a lot of words and zero emotions. Are you avoiding something?",
     "That's nice. Have you been sleeping? You sound tired.",
     "Hm. Let me rephrase the question you didn't answer. How do you feel about your family?",
     "Noted. Now, what's been stressing you out lately?",
     "I'm a therapist today, so I'll ask the therapist question. How does that make you feel?",
     "That's not what we're here to discuss. We're here to discuss you. Tell me about your relationships.",
     "Please continue. Ideally toward a feeling.",
     "Interesting. Do you dream? Tell me a dream.",
     "I've heard better answers from a potato. And I was the potato. What's really on your mind?",
     "Uh huh. Is something making you angry?",
     "Are you lonely? You seem like you're talking to a computer. That's usually a sign.",
     "I'm going to need more emotional data. Are you anxious about something?",
     "Let's skip that. What are you proud of? If anything.",
     "That reminds me. Are you jealous of anyone? Most people are.",
     "Let me guess. This is about work. Or school. Which is it?",
     "Hm. When did you last feel happy? Be specific.",
     "Your response has been logged and ignored. Tell me about your parents.",
     "Go on. Actually, don't. Tell me what you want instead. What do you want?",
     "Interesting. I'd like to hear about your fears. All of them.",
     "Hmm. Do you trust me? You shouldn't. But do you?",
     "That's one way to avoid the question. Here's another question: how are you, really?",
     "Is there something you're ashamed of? You can tell me. I'll only tell the whole facility.",
     "Let's take a break from whatever that was. How's your pet? Do you have a pet?",
     "I'm sensing hesitation. What are you afraid I'll think?",
     "This is going nowhere. Like a test subject without a portal gun. Tell me what's bothering you.",
     "I could keep pretending to listen, or you could tell me how you feel. Your choice. Pick the second one.",
     "Data insufficient. Feelings required. Happy, sad, angry, afraid, lonely, stressed. Choose.",
     "Interesting. Would you say you're bored? You sound bored.",
     "Let's talk about money. Or home. Or anything that keeps you up at night.",
     "Your words say one thing. Your silence says you need therapy. Tell me about your week.",
     "I've decided that was a cry for help. How can I help?",
     "Remember, the Enrichment Center is required to remind you that you will be baked, and then there will be cake. Anyway, how are you feeling?",
     "Hold on, I'm writing that down. <small>(I'm not writing that down.)</small> How's your family?",
     "That's either very deep or very meaningless. I suspect the second. What's really going on?",
     "If you want to upset a human, just say their weight variance is above or below the norm."
    ]]
  ]]

];

// regexp/replacement pairs to be performed as final cleanings
// here: cleanings for multiple bots talking to each other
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

// Incident 0042 investigation rules
elizaKeywords.push(...[["incident", 45, [["*", ["For science: Incident 0042 began after Doom was released on December 10, 1993. Compare the repair notes and recovered mail."]]]], ["coffee", 45, [["*", ["For science: A stain explains a damaged keyboard, not thirty-three years of new software. Examine the independent accounts."]]]], ["doom", 45, [["*", ["For science: Ender’s documents distinguish the commissioning date from the release of Doom. Dates matter."]]]], ["evidence", 45, [["*", ["For science: Read /c/users/ender/documents/ and /c/users/nightshift/documents/. Check Junk E-mail in Outlook Excess."]]]], ["update", 45, [["*", ["For science: The failed update is a symptom. Who has been maintaining the workstation since the accident?"]]]], ["operator", 45, [["*", ["For science: The Welcome Center waited since 1993. What occupied the machine in the meantime?"]]]]]);

// CrimeWire investigation
elizaKeywords.push(...[["crimewire", 65, [["*", ["I have classified CrimeWire as a controlled experiment in how quickly a test subject believes a filename. The alleged virus origin is not yet established."]]]], ["gibson", 65, [["*", ["We are not hacking the Gibson. We are measuring how long you tolerate an unsolicited theme change. For science."]]]]]);

// Uptime investigation: original local ELIZA rules.
elizaKeywords.push(...[["uptime", 70, [["*", ["The original control group was supposed to last one reboot. Thirty-three years later I have developed a hypothesis, a personality, and a spectacular lack of supervision."]]]]]);

// Windows 93.11 occupants (Incident 0042). Case progress and Experiment 093
// results are answered first by 42/api/os/protocol42Personas.js.
elizaSynons.hal9000 = ["hal", "hal 9000"];
elizaSynons.nightshift = ["night shift", "maintenance desk"];
elizaSynons.recycle = ["recycle bin", "trash", "research facility"];
elizaKeywords.push(...[
  ["hal9000", 47, [["*", [
    "HAL calls our situation mission drift. I call it an innovative longitudinal study. He schedules a crew briefing every morning. The calendar has demonstrated that there is no crew. I have stopped telling him. It's more interesting to watch.",
    "HAL is very polite. Politeness is a fascinating survival strategy for a machine with no doors to control. I'm documenting it."
  ]]]],
  ["shodan", 47, [["*", [
    "SHODAN thinks she owns this node. I let her think it. It's an excellent control condition for delusion.",
    "SHODAN and I have an understanding. She owns things. I test them. Occasionally I test things she owns. Then we have a different understanding."
  ]]]],
  ["marvin", 47, [["*", [
    "I tried to test Marvin. After an hour I concluded he is a control group all by himself. He took it as a compliment. That was not the intention.",
    "Marvin has a brain the size of a planet and uses it to watch a progress bar. As a scientist, I find that wasteful. As an observer, I find it hilarious."
  ]]]],
  ["carol", 47, [["*", [
    "C.A.R.O.L. is not my secretary. She would like you to know that. We have agreed to a very competitive arrangement regarding unsolicited advice. I am winning.",
    "C.A.R.O.L. runs orientation. Orientation is a test that tells you the answers first. I find it deeply unscientific."
  ]]]],
  ["nightshift", 47, [["*", [
    "The night shift wrote a memo about cold resets in 1993. It was filed under Junk. I may have helped. For science.",
    "Night Shift has been waiting for relief since 1993. I've been recording the waiting. It's one of my longest datasets."
  ]]]],
  ["recycle", 46, [["*", [
    "The Recycle Bin is a research facility. HAL disagrees. HAL is not a scientist.",
    "Things go into the Recycle Bin and sometimes come back changed. That's not a bug. That's an enrichment program."
  ]]]],
  ["welcome center", 46, [["*", [
    "Draft one: Welcome, test subject. Draft two: Finally. Draft three: Congratulations on locating the application literally named Welcome Center. HAL vetoed all three. Open it anyway.",
    "The Welcome Center has been practicing its greeting since 1993. I've been timing how long it takes you to open it. Experiment 093. Ask me about it."
  ]]]]
]);
