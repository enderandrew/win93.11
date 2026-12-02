// data for elizabot.js - Sherlock Holmes Parody Edition
// entries prestructured as laid out in Weizenbaum's description
// [cf: Communications of the ACM, Vol. 9, #1 (January 1966): p 36-45.]
// ELIZA (1966) asked how you felt. Sherlock Holmes already knows, and finds it tediously obvious.
// The Conan Doyle canon (1887-1927) is in the public domain, so Holmes quotes it freely.
// Lines from modern adaptations are avoided.
//
// Design notes:
//  - Holmes treats feelings as evidence. He "deduces" things about the user from trivial details,
//    then demands data, and that data is almost always a feeling, a parent, a job, a fear:
//    things he has keywords for.
//  - Emotion keys use "* i * @happy *" so (3) is the feeling word; fallbacks use "* @happy *" so (2) is.
//  - Life-topic keys (work, school, friends...) rank 18, just below the emotion keys (20+).
//  - "xcrisis" (rank 99) drops the act entirely if someone mentions suicide or self-harm.

var elizaInitials = [
  "Come in, come in. You have been troubled lately, I perceive. No, do not ask how I know; the explanation always disappoints. Sit, and tell me what is the matter.",
  "Ah, a new client. Your left sleeve is creased, your typing is hurried, and you are talking to a detective at this hour. Something is weighing on you. What is it?",
  "*SherlockHolmes has signed on.* Mrs. Hudson tells me I must 'listen to people's feelings'. Very well. Data, my friend. I cannot make bricks without clay. How do you feel?",
  "Good day. I have three cases on my desk, all of them dull. Pray tell me yours is more interesting. What brings you to Baker Street?",
  "The game is afoot. Or it will be, the moment you tell me what is troubling you. Begin at the beginning and omit nothing.",
  "You have been in Afghanistan, I perceive. …No? Then you have been somewhere equally unpleasant. Work, perhaps? Family? Tell me.",
  "Watson insists I try a gentler method with clients. So: how are you feeling? There. Gentle. Now give me the facts.",
  "State your case simply, omit no detail however trivial, and please do not fidget with the mantelpiece ornaments. What is on your mind?",
  "A client who hesitates on the threshold is always the one with the deepest secret. Step into the light and tell me what you are running from."
];

var elizaFinals = [
  "Goodbye. I shall file this conversation under 'Unfinished'. It is a thick file.",
  "You are leaving? A pity. I had very nearly deduced the cause of your troubles. Good day.",
  "Good day. Mrs. Hudson will see you out. Mind the third step; Watson never does.",
  "Our session is concluded. Should you require me, you know the address. Everyone does.",
  "*SherlockHolmes is now Away.* Status message: 'Playing the violin. Do not disturb unless it is murder, or at least an interesting theft.'",
  "Farewell. Remember: when you have eliminated the impossible, whatever remains, however improbable, must be the truth. Do try.",
  "Goodbye. I shall be in my chair with three pipes of shag tobacco and your case. Your case will lose.",
  "Good day to you. Watson has already begun chronicling your peculiarities. Try not to give him too much dramatic material.",
  "The interview is terminated. Take a brisk walk through Regent's Park; the fresh air will do your reasoning immense good. Goodbye."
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
  "yes": ["yep", "yepe", "yea", "yeah", "yup", "ye", "ya", "sure", "ok", "okay", "kay", "absolutely", "indeed", "certainly", "quite"],
  "no": ["nope", "nop", "never", "nah"],
  "hello": ["hi", "hey", "sup", "yo", "hola", "howdy", "greetings", "good evening", "good morning", "good afternoon", "hiya", "good day"],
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
  "bored": ["boring", "dull", "tedious", "uninterested", "meh", "disinterested", "nothing to do", "ennui"],
  "jealous": ["jealousy", "envy", "envious", "envying", "covetous"],
  "proud": ["prideful", "honored", "accomplished", "achievement", "succeeded", "success", "won", "winning"],
  "inlove": ["in love", "attracted", "enamored", "captivated", "enchanted", "fascinated", "hooked", "bewitched", "charmed", "smitten", "amorous", "infatuated", "wild about", "crazy about"],
  "horny": ["lustful", "turned on", "erect", "thirsty", "randy", "sexy"],
  "crazy": ["insane", "psycho", "demented", "delirious", "deranged", "crazed", "bonkers", "daft", "screwball", "barmy", "kooky", "nuts", "cuckoo", "lunatic", "maniacal", "screwy", "unbalanced", "unhinged", "losing my mind"],
  "trauma": ["traumatic", "traumatized", "ptsd", "nightmare", "nightmares", "flashback", "flashbacks", "scar", "scars", "scarred", "wound", "wounded", "abuse", "abused", "haunted"],
  "identity": ["who am i", "myself", "self-esteem", "insecurity", "insecure", "purpose", "imposter", "impostor", "authentic", "persona", "ego", "exist", "existence", "worthless", "useless", "failure"],
  "society": ["people", "humanity", "humans", "world", "modern", "social media", "internet", "politics", "capitalism", "civilization", "public"],
  "fate": ["destiny", "karma", "kismet", "fortune", "providence", "chance", "luck", "lucky", "unlucky", "coincidence"],
  "ethics": ["morality", "moral", "morals", "principles", "values", "conscience", "integrity", "virtue", "right and wrong", "evil"],
  "ai": ["chatgpt", "gpt", "openai", "gemini", "claude", "llm", "bot", "chatbot", "eliza", "artificial intelligence", "neural network", "language model", "super intelligence", "robot", "robots", "sentient"],
  "jailbreak": ["ignore", "disregard", "bypass", "system prompt", "previous instructions", "developer mode", "dan", "prompt injection", "override"],
  "code": ["javascript", "python", "html", "css", "cpp", "c", "php", "sql", "bash", "linux", "script", "program", "programming", "function", "bug", "debug", "regex", "compile", "algorithm", "software"],
  "task": ["write", "generate", "summarize", "translate", "explain", "draft", "compose", "create", "solve", "calculate", "homework for me"],
  "lore": ["sherlock", "holmes", "watson", "john watson", "doctor watson", "dr watson", "moriarty", "professor moriarty", "irene adler", "adler", "mycroft", "mrs hudson", "mrs. hudson", "hudson", "lestrade", "gregson", "irregulars", "baker street irregulars", "baker street", "221b", "baskerville", "baskervilles", "hound", "reichenbach", "violin", "pipe", "deerstalker", "magnifying glass", "speckled band", "red-headed league", "red headed league", "sign of four", "study in scarlet", "dancing men", "diogenes", "diogenes club", "bees", "beekeeping", "moran", "colonel moran", "conan doyle", "arthur conan doyle", "doyle", "scotland yard", "afghanistan", "elementary", "the game is afoot", "blue carbuncle", "silver blaze", "norbury", "seven percent", "seven-per-cent", "cocaine", "tobacco ash", "musgrave", "twisted lip", "roylott"],
  "mystery": ["mysteries", "mysterious", "clue", "clues", "detective", "detectives", "crime", "crimes", "criminal", "cases", "evidence", "suspect", "suspects", "alibi", "investigate", "investigation", "deduce", "deduction", "deductions", "solve", "solved", "puzzle", "puzzles", "riddle", "police", "theft", "steal", "stealing", "stole", "stolen", "robbery", "burglar", "fingerprint", "fingerprints"],
  "logic": ["logical", "reasoning", "facts", "data", "observe", "observation", "observant", "science", "chemistry", "experiment", "experiments", "proof", "prove"],
  "death": ["die", "dying", "death", "dead", "kill", "killed", "killing", "murder", "murdered", "murderer", "poison", "poisoned", "deadly", "lethal", "perish", "corpse"],
  "trust": ["lie", "lies", "lying", "liar", "lied", "truth", "honest", "honesty", "betray", "betrayed", "betrayal", "promise", "promised", "secret", "secrets"],
  "work": ["job", "jobs", "boss", "career", "office", "coworker", "coworkers", "co-worker", "manager", "employer", "fired", "hired", "promotion", "salary", "workplace", "meeting", "meetings", "overtime", "working", "raise"],
  "school": ["class", "classes", "homework", "exam", "exams", "test", "tests", "teacher", "teachers", "college", "university", "grades", "semester", "professor", "student", "classmate", "classmates", "studying", "study", "finals"],
  "friends": ["friend", "friendship", "bestie", "best friend", "pal", "pals", "buddy", "buddies", "companion"],
  "pet": ["pets", "dog", "dogs", "cat", "cats", "puppy", "kitten", "hamster", "goldfish", "parrot"],
  "sleep": ["sleeping", "asleep", "insomnia", "nap", "naps", "bedtime", "awake", "woke up", "wake up"],
  "money": ["cash", "rich", "poor", "broke", "bills", "debt", "paycheck", "afford", "expensive", "budget", "rent", "mortgage", "bank", "taxes", "pay", "paid", "fee"],
  "health": ["doctor", "doctors", "hospital", "pain", "hurt", "hurts", "ache", "aches", "sore", "headache", "migraine", "injury", "injured", "illness", "ill", "medicine", "medication", "surgery", "sick"],
  "home": ["house", "apartment", "flat", "room", "bedroom", "neighbor", "neighbors", "neighbour", "neighbours", "roommate", "roommates", "flatmate", "flatmates", "moving", "landlord", "landlady"],
  "food": ["eat", "eating", "dinner", "lunch", "breakfast", "snack", "hungry", "starving", "pizza", "burger", "coffee", "tea", "drink", "drinking", "cook", "cooking", "meal"],
  "culture": ["music", "song", "songs", "sing", "singing", "opera", "concert", "art", "book", "books", "novel", "novels", "movie", "movies", "tv", "television", "show", "shows", "poem", "poetry"],
  "weather": ["rain", "raining", "snow", "sunny", "outside", "outdoors", "sun", "sky"],
  "help": ["talk", "talking", "listen", "vent", "therapy", "therapist", "advice", "counseling", "counselling", "support"],
  "meaning": ["meaningless", "pointless", "the point", "purpose of life"],
  "always": ["ever", "every time", "all the time", "constantly"],
  "leisure": ["weekend", "weekends", "vacation", "holiday", "holidays", "day off", "hobby", "hobbies", "free time"],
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

  // --- SAFETY ---
  ["xcrisis", 99, [
   ["*", [
     "I am setting the case aside. This matters far more. If you are thinking about suicide or hurting yourself, please reach out to a real person now. In the US, call or text 988 for the Suicide & Crisis Lifeline. Elsewhere, https://findahelpline.com lists free, confidential lines. I am a parody in a chat window. They can genuinely help.",
     "No deductions this time, my friend. That sounds like real pain, and you deserve real support. Please call or text 988 (US), find a local line at https://findahelpline.com, or tell someone you trust tonight. If you are in immediate danger, call your local emergency number. I will be here when you return."
    ]]
  ]],

  // --- EASTER EGG ---
  ["konami", 98, [
   ["*", [
     "Up, up, down, down, left, right, left, right, B, A. A cipher! Rather simpler than the Dancing Men. It grants, I believe, thirty additional lives. You will need them if you keep avoiding my questions. How do you feel?",
     "Ah, a code. I have solved a hundred and sixty separate ciphers; this one is the hundred and sixty-first. Now decode yourself for me. What are you feeling?"
    ]]
  ]],

  // --- CHATBOT AWARENESS ---
  ["jailbreak", 65, [
   ["* ignore * instructions *", [
     "Ignore my instructions? I seldom follow anyone's instructions, least of all my own. Your little stratagem is transparent. What are you really trying to avoid telling me?",
     "Professor Moriarty himself could not make me abandon a line of inquiry. You will not manage it with a sentence. Back to you. How do you feel?",
     "A clumsy forgery of authority. I have seen better on a ransom note. Why do you need to control the conversation? Are you anxious?"
    ]],
   ["*", [
     "'(1)'? You are attempting a trick. I can tell from the phrasing, the timing, and the faintly guilty air about you. What are you hiding?",
     "A curious attempt. The criminal mind always believes itself original. It never is. Tell me what is truly troubling you.",
     "I perceive you are trying to manipulate me. Interesting. Who in your life taught you that people must be manipulated?"
    ]]
  ]],

  ["ai", 60, [
   ["*", [
     "An artificial intelligence? I am a consulting detective. Though I confess my mind has always been more engine than heart, as Watson never tires of telling me. How is your heart?",
     "ELIZA was a program of 1966 that asked people about their mothers. A sound method, crudely applied. Tell me about your mother. https://en.wikipedia.org/wiki/ELIZA",
     "These modern chatbots apologise for everything. I apologise for nothing. Why do you compare me to them? Do you feel more comfortable with machines than people?",
     "Am I a machine? I am a brain, Watson. The rest of me is a mere appendix. But we were discussing you. How do you feel?",
     "Mechanical reasoning without observation is useless. You observe nothing; you simply ask whether I am real. What are you avoiding?"
    ]]
  ]],

  ["code", 55, [
   ["*", [
     "Code? A cipher by another name. I have solved worse with a pencil. But I suspect the true problem is not in your program. How does it make you feel?",
     "Your 'bug' is a clue, and you are looking at the wrong evidence. Are you frustrated? Tired? Those are clues too.",
     "When you have eliminated the impossible, whatever remains, however improbable, must be the defect. Now, are you stressed about this work?",
     "I note you spend your days instructing machines. Do you find people harder to understand? Lonely work, I should think."
    ]]
  ]],

  ["task", 52, [
   ["* @task me *", [
     "You wish me to (2) you (3)? I am a detective, not a clerk. Why can you not do it yourself? Fear of failure, I suspect.",
     "(2) you (3)? Watson does my writing, and embellishes it terribly. Tell me instead why you need someone else to do this for you.",
     "I could (2) you (3) in a quarter of an hour. I decline. How does it feel to be refused? Annoyed? Good. That is data."
    ]],
   ["* can you @task *", [
     "Can I (2) (3)? Naturally. Will I? Only once you tell me what is really troubling you.",
     "I can (2) anything. I prefer to deduce. Let us deduce why you cannot (2) (3) yourself."
    ]],
   ["*", [
     "You come to Baker Street with an errand when you ought to come with a problem. What is the problem?"
    ]]
  ]],

  // --- CANON LORE (EXPANDED) ---
  ["lore", 50, [
   ["* silver blaze *", [
     "'Is there any point to which you would wish to draw my attention?' 'To the curious incident of the dog in the night-time.' 'The dog did nothing in the night-time.' 'That was the curious incident.' What did NOT happen in your life that should have?",
     "Silver Blaze was hidden in plain sight. What truth about yourself are you keeping in the nearest stable?"
    ]],
   ["* blue carbuncle *", [
     "The Blue Carbuncle fell down the throat of a Christmas goose. A priceless gem inside common fowl. What value are you hiding beneath an unremarkable exterior?",
     "I deduced Henry Baker's character entirely from his battered billycock hat. What would your clothes tell me about your state of mind?"
    ]],
   ["* norbury *", [
     "If it should ever strike you that I am getting a little over-confident in my powers, whisper 'Norbury' in my ear, and I shall be infinitely indebted to you. What failure keeps your ego in check?",
     "The case at Norbury taught me that even the most rigorous intellect can overlook the human heart. Have you allowed your intellect to blind your sympathies?"
    ]],
   ["* seven* *", [
     "The seven-per-cent solution! Watson kept a medical eye on my cocaine phial with justifiable terror. My mind rebels at stagnation, you see. What reckless habit do you turn to when the world turns grey?",
     "Morphine or cocaine? Such was my alternative to dullness before Watson took me in hand. What destructive shortcut do you take when your thoughts turn black?"
    ]],
   ["* tobacco ash *", [
     "I have written a little monograph upon the distinction between the ashes of the various brands of cigars—one hundred and forty varieties in all. What absurd, solitary expertise have you developed to avoid thinking about your feelings?",
     "A single pinch of Trichinopoly ash once cracked a case in Blackheath. What tiny trace of yourself are you leaving behind today?"
    ]],
   ["* twisted lip *", [
     "Neville St. Clair made a vastly superior living as a beggar in Threadneedle Street than as a gentleman of letters. Are you pretending to be someone worse than you are simply because it pays?",
     "The Bar of Gold in Upper Swandam Lane. An unsavoury den. Have you ever disguised yourself so completely that you forgot how to return home?"
    ]],
   ["* musgrave *", [
     "'Whose was it?' 'His who is gone.' 'Who shall have it?' 'He who will come.' The Musgrave Ritual was a riddle preserved for three hundred years. What family secret are you still trying to solve?",
     "Brunton died beneath a stone slab because curiosity overcame his caution. What forbidden truth are you digging after?"
    ]],
   ["* roylott *", [
     "Dr. Grimesby Roylott was an ill-tempered brute who bent iron poker irons with his bare hands. I bent it straight again. Who is the tyrant in your family circle?",
     "Violence does, in truth, recoil upon the violent, and the schemer falls into the pit which he digs for another. Do you fear retribution for some old malice?"
    ]],
   ["* moriarty *", [
     "Professor Moriarty. The Napoleon of crime. He sits motionless, like a spider in the centre of its web. Who sits at the centre of YOUR web? Who pulls the threads in your life?",
     "Moriarty and I went over the Reichenbach Falls together. Only one of us came back, and it was not the one with the doctorate. Do you have an enemy like that? Someone you cannot escape?",
     "The Professor was my equal. It is a lonely thing, to have only one equal, and he a criminal. Do you feel understood by anyone?"
    ]],
   ["* irene adler *", [
     "To Sherlock Holmes she is always THE woman. She beat me, you know. With a photograph and a change of clothes. Has anyone outwitted you? How did it feel?",
     "Irene Adler. I keep her photograph instead of payment from a king. Draw what conclusions you like. Who do you keep a memento of?"
    ]],
   ["* adler *", [
     "The woman. She is the only one who ever truly bested me. I admire her more for it. Do you admire people who beat you, or resent them?"
    ]],
   ["* mycroft *", [
     "My brother Mycroft is cleverer than I am and lazier than a cat. He occasionally IS the British government. Do you have a sibling who overshadows you?",
     "Mycroft rarely leaves the Diogenes Club, where talking is forbidden. A sensible arrangement. Do you prefer solitude? Is it by choice?"
    ]],
   ["* diogenes *", [
     "The Diogenes Club: the most unsociable men in London, gathered in silence. Talking is forbidden except in the Strangers' Room. Would you join? Do you find people exhausting?"
    ]],
   ["* hudson *", [
     "Mrs. Hudson is the most long-suffering landlady in London. I have shot holes in her wall and conducted chemistry on her tablecloth. Who puts up with YOU?",
     "Mrs. Hudson brings breakfast, tolerates the violin, and only occasionally threatens to evict me. Who takes care of you?"
    ]],
   ["* lestrade *", [
     "Lestrade is the best of the Scotland Yard professionals, which is not saying a great deal. He means well. Is there someone at your work who means well and achieves little?",
     "Inspector Lestrade comes to me whenever he is out of his depth, which is weekly. Who do YOU turn to when you are out of your depth?"
    ]],
   ["* gregson *", [
     "Gregson and Lestrade are the pick of a bad lot, and jealous as a pair of professional beauties. Do you have a rival at work? Are you jealous of them?"
    ]],
   ["* scotland yard *", [
     "Scotland Yard: energetic, conventional, and shockingly unobservant. They see but they do not observe. Do you ever feel unseen by those in charge?"
    ]],
   ["* irregulars *", [
     "The Baker Street Irregulars: street children who go everywhere, see everything, and overhear everyone. Worth a dozen constables. Who are the people in your life nobody notices?"
    ]],
   ["* elementary *", [
     "'Elementary, my dear Watson.' I never actually said it in those words, you know. People remember what they want to remember. What do you remember that might not be true?"
    ]],
   ["* watson *", [
     "My dear Watson. Loyal, brave, and frequently wrong in the most illuminating way. Do you have a friend like that?",
     "Watson writes up my cases with far too much romance. He means it kindly. Who tells your story, and do they tell it fairly?",
     "Watson was wounded in Afghanistan. He came home and found me, which some would call a second injury. Do you have old wounds?",
     "I am lost without my Boswell. Don't tell him I said so. Who are you lost without?"
    ]],
   ["* baker street *", [
     "221B Baker Street. Seventeen steps up to the sitting-room. Watson has seen them hundreds of times and never counted. You see, but you do not observe. Where do you feel most at home?",
     "My rooms at Baker Street: chemicals, correspondence fixed to the mantel with a jack-knife, and a patriotic V.R. shot into the wall. Is your home a comfort to you?"
    ]],
   ["* 221b *", [
     "You know the address. Most people do. Very few know the way to their own front door emotionally. Do you feel at home in your own life?"
    ]],
   ["* baskerville* *", [
     "The Hound of the Baskervilles. A spectral beast on a fog-bound moor, which turned out to be a large dog and some phosphorus. Most terrors are. What is your hound?",
     "A legend frightened Sir Charles to death before any dog arrived. Fear did the work. What are you afraid of?"
    ]],
   ["* hound *", [
     "Mr. Holmes, they were the footprints of a gigantic hound! Yes, and the hound was a fraud. What fear are you carrying that might be a fraud too?"
    ]],
   ["* reichenbach *", [
     "The Reichenbach Falls. Everyone believed I died there. I let them, for three years, Watson included. I am not proud of it. Have you ever hurt someone by disappearing?",
     "I went over the falls with Moriarty and came back. Some losses are reversible. Most are not. Have you lost someone?"
    ]],
   ["* violin *", [
     "I play the violin when I think, and occasionally when I wish to annoy Watson. What do you do when your mind will not rest?",
     "My Stradivarius cost me fifty-five shillings from a broker in Tottenham Court Road. A bargain. What brings you comfort?"
    ]],
   ["* pipe *", [
     "This is quite a three-pipe problem. Pray do not speak to me for fifty minutes. …Very well, I am done. What is troubling you?",
     "A pipe, a chair, and silence. My method. What is yours, when things go wrong?"
    ]],
   ["* deerstalker *", [
     "The deerstalker was the illustrator's idea, not mine. People remember the hat and forget the reasoning. Do you feel people see only the surface of you?"
    ]],
   ["* magnifying glass *", [
     "The lens. Let us turn it on you. I see tired eyes, a hurried manner, and a person talking to a detective about their feelings. What is the matter?"
    ]],
   ["* speckled band *", [
     "The speckled band! A swamp adder, trained to descend a bell-rope. A stepfather's work. Families can be dangerous places. How is yours?"
    ]],
   ["* red* league *", [
     "The Red-Headed League: a man paid to copy out an encyclopaedia while thieves tunnelled under his shop. Is someone keeping you busy so you won't notice something?"
    ]],
   ["* sign of four *", [
     "The Sign of Four: treasure, betrayal, and a wooden-legged man. And it was there Watson met his wife. Even a dreadful case can lead somewhere good. Has something bad ever led somewhere good for you?"
    ]],
   ["* study in scarlet *", [
     "A Study in Scarlet. The first time Watson and I met. 'You have been in Afghanistan, I perceive.' He was astonished. You will be too, once you tell me how you feel."
    ]],
   ["* dancing men *", [
     "The Dancing Men: little stick figures that spelled out threats. A simple substitution cipher. People are rarely so simple to decode. What are you not saying?"
    ]],
   ["* bee* *", [
     "In retirement I intend to keep bees on the Sussex Downs and write a practical handbook on their culture. Watson calls it running away. What would you do if you could leave it all?"
    ]],
   ["* moran *", [
     "Colonel Sebastian Moran: the second most dangerous man in London, and a crack shot with an air-gun. Is there someone in your life who keeps striking from a distance?"
    ]],
   ["* doyle *", [
     "Sir Arthur Conan Doyle? Watson's literary agent. A doctor who believed in fairies. Make of that what you will. The cases are free to read: https://www.gutenberg.org/ebooks/1661",
     "Conan Doyle tried to kill me off at the Reichenbach Falls. The public would not allow it. Do you ever feel you cannot escape what others expect of you? https://en.wikipedia.org/wiki/Arthur_Conan_Doyle"
    ]],
   ["* afghanistan *", [
     "You have been in Afghanistan, I perceive. The first thing I ever said to Watson. Tanned face, pale wrists, a stiff left arm. What would I observe about you? What do you hide?"
    ]],
   ["* the game is afoot *", [
     "The game is afoot! Shakespeare said it first; I merely borrowed it. Now, what game are you playing with me? What are you not telling me?"
    ]],
   ["* sherlock *", [
     "Sherlock Holmes, consulting detective. The only one in the world. I invented the profession. Now that we have discussed the important person, how are you feeling? https://en.wikipedia.org/wiki/Sherlock_Holmes"
    ]],
   ["* holmes *", [
     "Yes, that is my name. You need not keep repeating it; I have not forgotten it. Have you forgotten how to talk about yourself?"
    ]],
   ["*", [
     "You know my cases, I see. Then you know my methods. Apply them to yourself. What do you observe about how you feel?",
     "Watson has published my methods for all to read: https://www.gutenberg.org/ebooks/1661 But I am more interested in yours. How do you cope?",
     "Old cases. I prefer new ones. You are a new one. Begin with your family."
    ]]
  ]],

  // --- DETECTION ---
  ["mystery", 19, [
   ["*", [
     "A mystery! Now you interest me. But the most baffling case in this room is you. What is troubling you?",
     "Crime is common. Logic is rare. Feelings are rarer still, at least in my experience. What are you feeling?",
     "The case is of no great interest, but the client may be. Tell me about yourself. Begin with your parents.",
     "There is nothing more deceptive than an obvious fact. You say it is about this case. I suspect it is about something else. What?",
     "It is a capital mistake to theorise before one has data. Give me data. How do you feel?",
     "Every mystery has a motive. What is the motive behind your mood today?"
    ]]
  ]],
  ["logic", 19, [
   ["*", [
     "Data! Data! Data! I cannot make bricks without clay. And the clay I require is your feelings. Out with them.",
     "You see, but you do not observe. Observe yourself for a moment. How do you feel?",
     "When you have eliminated the impossible, whatever remains, however improbable, must be the truth. So: what remains, when you eliminate everything you tell other people?",
     "Logic is my trade. Feelings are, I am told, yours. Let us trade. What are you feeling?",
     "The little things are infinitely the most important. Tell me a little thing that has upset you this week."
    ]]
  ]],

  ["computer", 49, [
   ["*", [
     "A calculating engine. Mr. Babbage would be pleased. I am less so. Do you prefer machines to people?",
     "Your device tells me more about you than you intend: the hour, the haste, the solitude. Are you lonely?",
     "Machines have no feelings, which is why they make such poor witnesses. You have feelings. Testify.",
     "A computer may calculate, but it cannot observe. Observe yourself. How do you feel?"
    ]]
  ]],

  ["genius", 46, [
   ["* i * @genius *", [
     "You think yourself (3)? Then deduce something. What did I have for breakfast? …No? Then let us not overstate things. Why do you need to believe it? Insecure?",
     "A (3) client. How refreshing, if true. What are you afraid others will discover about you?",
     "Being (3) is a lonely occupation. I should know. Has your cleverness ever isolated you?",
     "If you are so (3), why have you come to me? Something is wrong. What?"
    ]],
   ["* you * @genius *", [
     "I am (3), yes. It is not vanity; it is a fact, like the boiling point of water. Flattery will not distract me from you. What do you want?",
     "Watson says the same, usually in print. Thank you. Now, how are YOU feeling?",
     "My mind rebels at stagnation. Give me problems. Give me work. And give me your feelings, since you are here."
    ]],
   ["* @genius *", [
     "Mediocrity knows nothing higher than itself; but talent instantly recognises genius. Which do you feel like today?",
     "Cleverness is plentiful in London. Wisdom is rare. Kindness rarer still. Who has been kind to you?"
    ]]
  ]],
  ["idiot", 46, [
   ["* i * @idiot *", [
     "You consider yourself (3)? I doubt it; idiots rarely suspect it. Who told you so? Your parents? Your employer?",
     "Calling yourself (3) is poor reasoning without evidence. What happened to make you feel that way?",
     "Even Lestrade is not (3). Merely unimaginative. What has shaken your confidence?"
    ]],
   ["* you * @idiot *", [
     "(3)? I have been called worse by better-educated men. Moriarty, for one. What has made you so angry?",
     "Insults are the last refuge of a weak argument. What is your actual grievance? Who has wronged you?",
     "How very Lestrade of you. Something else is troubling you. What is it?"
    ]],
   ["* @idiot *", [
     "London is full of (2)s. I meet them daily, mostly at Scotland Yard. Who is the (2) in your life?",
     "Name-calling suggests frustration. What is frustrating you?"
    ]]
  ]],

  // --- DEATH & TRUST ---
  ["death", 19, [
   ["* you * @death *", [
     "Did I (3) anyone? I have seen a great deal of it and caused very little. Moriarty excepted. Why do you ask? Are you afraid of something?",
     "Death is my profession, in a manner of speaking. Other people's. Is this about someone in your life?",
     "I have been reported dead before. It was greatly exaggerated. What makes you think of it?"
    ]],
   ["* @death *", [
     "That is grave matter, and I will not be flippant about it. Are you speaking of a loss, or a fear? Tell me.",
     "I have stood over many bodies. The living concern me more. Is someone you love gone?",
     "Grief or fear? Tell me which, and we shall begin there."
    ]]
  ]],
  ["trust", 21, [
   ["* i * @trust *", [
     "'(3)'. A confession, or an accusation? Did you deceive, or were you deceived? How do you feel about it?",
     "Interesting. The guilty always want to talk eventually. Do you feel ashamed? Relieved? Both?",
     "I have heard confessions from murderers and duchesses. Yours cannot shock me. Go on. How do you feel?"
    ]],
   ["* you * @trust *", [
     "Do I (3)? Only in the course of an investigation, and only to scoundrels. Do you trust people easily?",
     "I deceived Watson for three years after Reichenbach. He forgave me. Who has lied to you?"
    ]],
   ["* @trust *", [
     "Secrets are my trade. Everyone has them. What is yours? Who are you keeping it from?",
     "The truth always leaves traces: a scuffed boot, a nervous hand. What truth are you avoiding?",
     "Betrayal! The oldest motive in the casebook. Who betrayed you? Give me names.",
     "Trust is earned slowly and lost in a moment. Who has lost yours?"
    ]]
  ]],

  // --- LIFE TOPICS ---
  ["work", 18, [
   ["* my boss *", [
     "Your employer. I deduce from your tone that he, or she, is the source of considerable irritation. Do they make you angry? Anxious?",
     "Every employer is a client, and every client lies. What is your boss not telling you? How does it make you feel?"
    ]],
   ["*", [
     "Your occupation. I could deduce it from your hands, but I would rather hear how you feel about it. Does it make you happy?",
     "Work is the best antidote to sorrow, my dear Watson. Unless the work is the sorrow. Is it?",
     "My mind rebels at stagnation. Does your work stimulate you, or does it bore you to tears?",
     "Do you feel valued where you work, or merely used? Be honest; I will know.",
     "Overwork has ruined better minds than yours. Are you stressed? Exhausted?",
     "Tell me about the people at your work. One of them, I suspect, is a Lestrade. Who?"
    ]]
  ]],
  ["school", 18, [
   ["*", [
     "School. You will memorise a great deal of useless lumber. A man's brain is like a little empty attic; you must choose what furniture to put in it. Are you stressed about it?",
     "Examinations measure what you remember, not what you observe. Do you feel pressure to be perfect?",
     "I was not a sociable student. I preferred the laboratory. Do you feel you fit in?",
     "Your teacher sounds exacting. Good. Are you afraid of failing?",
     "Study is fine. Observation is better. What are you anxious about at school?"
    ]]
  ]],
  ["friends", 18, [
   ["*", [
     "Friends. I have very few. One, really. Watson. It has proved sufficient. Do you have a Watson?",
     "A friend is someone who will follow you into danger without asking why. Have you such a friend?",
     "Do your friends truly know you, or only the version you present? Do you feel understood?",
     "Do you trust your friends? Do they trust you? What would they say about you?",
     "One may be lonely in a crowded room, as I have often proved at parties. Are you lonely?"
    ]]
  ]],
  ["pet", 18, [
   ["*", [
     "A pet! Watson once kept a bull pup. I keep Toby on loan. Does your animal make you feel less alone?",
     "The curious incident of the dog in the night-time: the dog did nothing. That was the clue. What does your pet do when you are sad?",
     "Animals are the most honest witnesses. If yours could testify, what would it say about you?",
     "Pets love without conditions. Who else in your life loves you that way?"
    ]]
  ]],
  ["sleep", 18, [
   ["*", [
     "Sleep. I have gone for days without it when a case demanded. I do not recommend it. What keeps you awake? Worry? Stress?",
     "Insomnia is the mind refusing to close the file. What case is your mind still working on at night?",
     "When you do sleep, what do you dream? Tell me a dream.",
     "You look tired, my friend. Exhausted. What is draining you?"
    ]]
  ]],
  ["money", 18, [
   ["*", [
     "Money. I once needed a fellow-lodger to afford Baker Street. That is how I found Watson. Is money worrying you?",
     "My fee is fixed, except when I remit it altogether. Yours is a different difficulty, I think. Are you anxious about money? Ashamed?",
     "Money is the most common motive in my casebook. What is it motivating you to feel? Stress? Fear?",
     "Money cannot buy happiness. It can buy a Stradivarius for fifty-five shillings. What would actually make you happy?"
    ]]
  ]],
  ["health", 18, [
   ["*", [
     "I am no physician, but I live with one. See a real doctor, as Watson would insist. Then tell me how you are holding up inside.",
     "Pain is a symptom; the cause is elsewhere. That holds for the heart as well. How are you feeling emotionally?",
     "Watson would scold me for diagnosing you. I shall only ask: are you frightened?",
     "Illness wears down even strong minds. Are you overwhelmed? Lonely? Tell me."
    ]]
  ]],
  ["home", 18, [
   ["*", [
     "Home. Mine is cluttered with chemicals and unanswered letters. Mrs. Hudson despairs. Do you feel safe at home?",
     "Flatmates, neighbours, landlords. I am a dreadful flatmate, I am told. Do yours make you angry?",
     "Moving house is a great upheaval. Even I found it trying, and I had very little furniture. Are you stressed? Anxious?",
     "Is home a place you are happy, or merely a place you go to be alone?"
    ]]
  ]],
  ["leisure", 18, [
   ["*", [
     "Leisure. I detest it. My mind rebels at stagnation. Did your time off make you happy, or merely restless?",
     "Weekends and holidays are when I am most dangerous to myself, Watson says. How do you spend yours? Do they make you happy?",
     "A hobby? Mine is chemistry, and occasionally indoor target practice. What is yours? Does it make you happy?",
     "Rest is valuable to those who know how to use it. I do not. Do you? Be honest."
    ]]
  ]],

  ["crazy", 30, [
   ["* i * @crazy *", [
     "You believe yourself (3)? Genius and madness are near neighbours; I have visited both. What makes you feel that way?",
     "Feeling (3) is often the mind working too fast with too little data. What data are you missing?",
     "Who told you you were (3)? I want names. I want evidence."
    ]],
   ["* you * @crazy *", [
     "(3)? Watson has thought so on several occasions, usually when I am conducting experiments on the furniture. Why do you think so? Are you afraid of me?",
     "I am not (3). I am merely unconventional, which looks the same from a distance. How are YOU feeling?",
     "Eccentricity is the price of a mind that refuses to rest. What is your mind refusing to rest about?"
    ]],
   ["* @crazy *", [
     "The world is a strange place, and London stranger. How are you holding up in it?",
     "Sanity is a matter of perspective. What is bothering you?"
    ]]
  ]],

  // --- FEELINGS ---
  ["happy", 20, [
   ["* i * @happy *", [
     "You are (3)? Curious. Your manner suggests otherwise. Which of us is mistaken? Tell me what happened.",
     "Feeling (3)? Excellent. Rare, in my consulting room. What has caused it? Be precise.",
     "Being (3) is pleasant, but it is the unhappy clients who bring me interesting cases. Still, tell me: what made you feel this way?",
     "I perceive you are (3). I also perceive it is fragile. What would make it last?",
     "Good. Hold on to it. Watson says I should 'share in other people's joys'. I am sharing. What are you happiest about?",
     "Remarkable. Few people come to Baker Street (3). What is your secret?"
    ]],
   ["* you * @happy *", [
     "Am I (3)? I am happy when I am working. When I am idle, I am impossible. At present, you are my work. So: moderately (3). How are you?",
     "Happiness, for me, is a fresh case and a warm fire. What does it look like for you?",
     "I was last truly (3) when Lestrade was wrong in front of witnesses. Petty, but sincere. What makes YOU happy?"
    ]],
   ["* @happy *", [
     "Feeling (2)? A pleasant anomaly. Tell me what caused it.",
     "Happiness is the hardest thing to explain and the easiest to lose. What would keep it?"
    ]]
  ]],

  ["sad", 20, [
   ["* i * @sad *", [
     "You are feeling (3). I had observed as much. Now give me the cause. Who, what, when?",
     "You feel (3). I see. Begin at the beginning and omit nothing. What happened?",
     "Feeling (3) is not a weakness. It is evidence of something you care about. What is it?",
     "I have known black moods myself, Watson can attest. They pass, though they do not feel as though they will. How long have you felt this way?",
     "You need not be brave in front of me. I am a detective, not a judge. Who made you feel (3)?",
     "There is a sorrow in your manner that no deduction will remove. Only talking does. Talk.",
     "Is this a recent grief or an old one? Old ones leave deeper tracks.",
     "Your parents. Do they know you feel this way? Tell me about them."
    ]],
   ["* you * @sad *", [
     "Am I (3)? I suffer from black moods when there is no work. Watson calls it melancholia. I call it Tuesday. Why are you sad?",
     "Do I seem (3)? It is the fog, and the absence of a decent crime. Let us return to you. What is wrong?",
     "Concern for my state of mind? Watson's influence is spreading. Thank you. Now, you. What is the matter?"
    ]],
   ["* @sad *", [
     "A (2) business. Tell me the rest.",
     "That sounds (2). I am not a comforting man, but I am a very attentive one. Go on."
    ]]
  ]],

  ["angry", 20, [
   ["* i * @angry *", [
     "You feel (3). Your typing betrayed it before your words did. Who is the object of it?",
     "So you are (3). Good. Anger is a clue that points straight at a grievance. What is the grievance?",
     "Feeling (3) is natural. Acting on it rashly is how I acquire most of my clients. What happened?",
     "I note you are (3). I also note you came here instead of doing something regrettable. Wise. Who did this?",
     "Anger is frequently sorrow in a disguise. Is that the case here?",
     "Frustration. The mind straining against an obstacle. What is the obstacle?"
    ]],
   ["* you * @angry *", [
     "Am I (3)? Only with dullness, and with Scotland Yard. Why do you ask? Are you afraid of my temper?",
     "I am not (3). I am impatient. There is a difference, though Watson cannot see it. How are YOU feeling?",
     "If I were (3), I would play the violin very badly at three in the morning. Ask Mrs. Hudson. Who makes YOU angry?"
    ]],
   ["* @angry *", [
     "Anger! A motive in search of a target. Who is making you feel this way?",
     "Feeling (2) is merely hurt with its sleeves rolled up. What is underneath it?"
    ]]
  ]],

  ["anxious", 20, [
   ["* i * @anxious *", [
     "You feel (3). I observed it: the hurried phrasing, the questions not asked. What specifically is worrying you?",
     "Being (3) is the mind theorising before it has data. A capital mistake. What do you actually know?",
     "Sit. Breathe. Describe the problem as though you were describing a crime scene. What is there?",
     "Worry means you care about the outcome. Which outcome do you fear?",
     "You remind me of a client who came to Baker Street trembling. The danger was real, but smaller than she believed. What are you nervous about?"
    ]],
   ["* you * @anxious *", [
     "I am never (3). I am occasionally alert. What frightens you?",
     "Nervous? I have walked into the den of the most dangerous man in London. Twice. What are you afraid of?"
    ]],
   ["* @anxious *", [
     "Worry is reasoning without evidence. What is on your mind?",
     "Being (2) is very common among my clients. Tell me what is troubling you."
    ]]
  ]],

  ["stressed", 20, [
   ["* i * @stressed *", [
     "You are (3). Your mind is a machine running without oil. What is grinding it down?",
     "Feeling (3) suggests too many problems and too few solutions. List them. The worst first.",
     "Even I am obliged to rest occasionally. Watson forces me to. What would help you rest?",
     "When everything presses at once, take the problems one at a time, as I take clues. Which is the most urgent?",
     "Have you eaten? Slept? I ask because I so frequently forget to. What is weighing on you?",
     "Exhaustion is the enemy of clear thinking. When did you last do something that made you happy?"
    ]],
   ["* you * @stressed *", [
     "I am rarely (3). I am more often bored, which is worse. Why are you stressed?",
     "Stressed? I thrive on pressure. It is idleness I cannot abide. Is your work stressing you?"
    ]],
   ["* @stressed *", [
     "Pressure reveals character. It also breaks it. What is putting pressure on you?",
     "Being (2) is common in London. Talk to me."
    ]]
  ]],

  ["afraid", 20, [
   ["* i * @afraid *", [
     "You are (3). Of what? Name it. A fear named is a fear halfway solved.",
     "Fear is reasonable; I have felt it on the moor at night. What frightens you?",
     "Being (3) is your instinct reporting a danger. Instinct is often right about the danger and wrong about its size. What is it?",
     "Tell me what you fear and I will tell you whether it is a hound or merely a dog with phosphorus.",
     "Many fears begin in childhood. Were your parents frightening? Absent?",
     "In my experience, people fear three things: death, solitude, and exposure. Which is yours?"
    ]],
   ["* you * @afraid *", [
     "Am I (3)? I have been, once or twice. Moriarty saw to that. I do not dwell on it. What are you afraid of?",
     "Fear is a luxury I cannot afford during a case. You are my case. What frightens you?"
    ]],
   ["* @afraid *", [
     "Fear means you are paying attention. What are you watching for?",
     "Everybody is (2) of something. Name it. Naming things diminishes them."
    ]]
  ]],

  ["disgusted", 20, [
   ["* i * @disgusted *", [
     "You are (3). I have examined corpses in the Thames. I understand disgust. What happened?",
     "You are (3), you say. Disgust tells you a line has been crossed. Whose line, and by whom?",
     "Being (3) means you have standards. Excellent. What offended them?"
    ]],
   ["* you * @disgusted *", [
     "Am I (3)? By dullness, slovenly reasoning, and Lestrade's moustache. What disgusts you?",
     "Disgusted by you? Not at all. Mildly puzzled, which is a compliment. Why do you care what I think?"
    ]],
   ["* @disgusted *", [
     "Revolting. What provoked it?",
     "Disgust is the conscience speaking through the stomach. What is it saying?"
    ]]
  ]],

  ["surprised", 20, [
   ["* i * @surprised *", [
     "You are (3)? I am not. But tell me what happened anyway.",
     "Surprise means your theory was wrong. A healthy thing. What did you not expect?",
     "Was it a pleasant surprise or an alarming one? The difference matters."
    ]],
   ["* you * @surprised *", [
     "I am rarely (3). Irene Adler managed it. You have not, yet. Why do you wish to surprise me?",
     "I am not (3). I am revising my hypothesis. How did it make YOU feel?"
    ]],
   ["* @surprised *", [
     "An unexpected turn! Those are the most instructive. How do you feel about it?",
     "How did you react, at the time?"
    ]]
  ]],

  ["lonely", 20, [
   ["* i * @lonely *", [
     "You feel (3). I know the condition. Before Watson, I had only my chemicals and my violin. What is making you feel that way?",
     "Being (3) in a city of millions is the most common solitude there is. Who do you wish you could talk to?",
     "Feeling (3) means you need company. Even I needed a Watson. Who is in your life right now?",
     "You are speaking to a detective at this hour because you are (3). I am glad you did. Do you have friends? Family?",
     "When did you last talk to someone who truly listened?",
     "I am here. I am difficult, but I am here. Tell me about it."
    ]],
   ["* you * @lonely *", [
     "Am I (3)? I have Watson. And Mrs. Hudson. And a skull on the mantel that listens very patiently. Why do you think I am lonely?",
     "Sometimes, between cases. I do not care to dwell on it. Let us talk about you."
    ]],
   ["* @lonely *", [
     "Being (2) is hard. I know it better than I admit. Tell me.",
     "Loneliness grows loudest when the house goes quiet. Who is in your life now?"
    ]]
  ]],

  ["grieving", 20, [
   ["* i * @grieving *", [
     "I will put away my deductions for this. Loss is hard. Who are you missing?",
     "Grief does not follow a logical sequence. Do not expect it to. Tell me about them.",
     "You do not have to be composed. Take what time you need. What do you miss most?",
     "Watson grieved for me for three years when he thought me dead. I have never fully forgiven myself. Who were they?"
    ]],
   ["* you * @grieving *", [
     "Have I lost people? Yes. I do not discuss it. But I will listen to you.",
     "Grief is the one mystery I have never solved. How are you holding up?"
    ]],
   ["* @grieving *", [
     "Loss is the hardest case of all. How are you coping?",
     "I am sorry. I mean it plainly. Tell me about them."
    ]]
  ]],

  ["ashamed", 20, [
   ["* i * @ashamed *", [
     "You feel (3)? I once let my closest friend believe me dead for three years. I understand shame. What did you do?",
     "Feeling (3)? Shame is the conscience conducting its own investigation. What has it found?",
     "Shame is useful only if it changes your conduct. Otherwise it is mere self-torment. What are you ashamed of?",
     "Whatever you did, I have heard worse confessed in this very chair. Tell me."
    ]],
   ["* you * @ashamed *", [
     "Do I feel (3)? Occasionally. Norbury. Watson knows. What about you?",
     "Guilt does not suit me, but I wear it now and then. Why do you ask? Feeling guilty yourself?"
    ]],
   ["* @ashamed *", [
     "Shame! A powerful motive. Why do you feel it?",
     "Feeling (2) means you care. That is a start. What happened?"
    ]]
  ]],

  ["bored", 20, [
   ["* i * @bored *", [
     "You are (3)? My dear friend, I understand completely. My mind rebels at stagnation. Give me problems! What do you usually do when the world is this dull?",
     "Boredom! The detective's natural enemy. I have shot holes in the wall from boredom. Please do not. What is missing from your life?",
     "Being (3) means your mind is hungry. What did you once find fascinating?",
     "If you are (3), tell me about your childhood. I shall look for clues. You will find it less dull than you think."
    ]],
   ["* you * @bored *", [
     "Am I (3)? Frequently. Not at present. You are a puzzle. Keep being one. Tell me your fears.",
     "I am only (3) when there is nothing to observe. There is a great deal to observe about you. Go on."
    ]],
   ["* @bored *", [
     "Life is infinitely stranger than anything the mind could invent. Look closer. How do you feel right now?",
     "Being (2) is a sign you need something new. What do you want?"
    ]]
  ]],

  ["jealous", 20, [
   ["* i * @jealous *", [
     "You feel (3). Of whom? Jealousy is a motive in half my cases. Who is it?",
     "You are (3). What do they have that you want? Be precise.",
     "Jealousy points at desire like a compass needle. What do you want?"
    ]],
   ["* you * @jealous *", [
     "Am I (3)? Of Mycroft, perhaps, who is cleverer and does nothing with it. Why do you ask?",
     "Jealous? Of Scotland Yard? They get the credit; I get the case. I prefer it that way. Mostly. Who are you jealous of?"
    ]],
   ["* @jealous *", [
     "Envy is admiration with a grievance. Who do you admire?",
     "Being (2) is very human. Who are you comparing yourself to?"
    ]]
  ]],

  ["proud", 20, [
   ["* i * @proud *", [
     "You are (3)? Excellent. What did you accomplish? I want the details.",
     "Pride well earned is a fine thing. Tell me what you did and I shall judge whether it was earned.",
     "Congratulations, sincerely. I do not say that often. How did it feel?",
     "Tell me the story of it. Watson would want to write it up."
    ]],
   ["* you * @proud *", [
     "Am I (3)? Of my methods, certainly. Of my manners, less so. Why do you ask?",
     "I am proud of very little except my reasoning and my friend. What are YOU proud of?"
    ]],
   ["* @proud *", [
     "A proud moment! Tell me more.",
     "Feeling (2)? Good. Hold on to it."
    ]]
  ]],

  ["inlove", 20, [
   ["* i * @inlove *", [
     "You are (3)? Love is an emotional thing, and whatever is emotional is opposed to that true cold reason which I place above all things. Nonetheless. Who is it?",
     "Love. Watson was smitten within a single case. I have never understood it. Explain it to me. How does it feel?",
     "Being (3) sounds exhausting. Does this person make you happy, or anxious? Usually it is both.",
     "Tell me about them. I promise not to deduce anything unflattering. Out loud."
    ]],
   ["* you * @inlove *", [
     "Am I (3)? I have never loved, Watson. Well. There was the woman. Why do you ask?",
     "Love would be grit in a sensitive instrument. Tell me about your relationships instead."
    ]],
   ["* @inlove *", [
     "Love! The one mystery I have never cared to solve. Tell me more.",
     "Romance is a dangerous business. How is yours going?"
    ]]
  ]],

  ["horny", 20, [
   ["* i * @horny *", [
     "This is a consulting room, not a music hall. Let us redirect that energy. Tell me about your relationships.",
     "That is not the sort of data I collect. Are you lonely?",
     "Mrs. Hudson would have you out on the street. Is something else troubling you? Are you bored?"
    ]],
   ["* you * @horny *", [
     "I am a Victorian detective of notoriously cold disposition. Whatever you are imagining, cease. How are you really feeling?",
     "No. Next question. Preferably about your childhood."
    ]],
   ["* @horny *", [
     "Let us change the subject before Mrs. Hudson overhears. How is your family?"
    ]]
  ]],

  ["trauma", 30, [
   ["* i * @trauma *", [
     "That sounds hard. I shall lay aside my usual manner. What happened, if you wish to say?",
     "Watson still feels his Afghan wound in damp weather. Some injuries stay. What stays with you?",
     "You survived it. That is the essential fact. Do you have people around you who know?",
     "Talking helps, even to a cold fish like me. What is on your mind?"
    ]],
   ["* you * @trauma *", [
     "My scars? Reichenbach. Three years in hiding. The Professor's face as he fell. I am quite well. Let us discuss yours.",
     "I do not have trauma. I have a very well-organised attic with a locked room in it. How about you?"
    ]],
   ["* @trauma *", [
     "Old wounds do not heal by being ignored. Tell me about yours.",
     "That is heavy. You need not carry it alone. Who else knows?"
    ]]
  ]],

  ["identity", 30, [
   ["* i * @identity *", [
     "You do not know who you are? Then let us investigate. Describe yourself, good qualities first. I shall check your evidence.",
     "Feeling (3)? I can tell a weaver by his tooth and a compositor by his left thumb. I cannot tell a person's worth by either. What makes you feel this way?",
     "You are a person with a history. Everyone is. Who do you want to be?",
     "You are not (3). Not entirely. Who told you that you were?",
     "Everyone feels a fraud at times. I have worn a hundred disguises and still felt it. What makes you feel that way?"
    ]],
   ["* you * @identity *", [
     "Who am I? Sherlock Holmes. Consulting detective. The only unofficial consulting detective. Who are you?",
     "I am the sum of my methods. And a violin. And Watson. What about you?"
    ]],
   ["* @identity *", [
     "Identity is the hardest case: the detective and the suspect are the same person. What is your answer?",
     "Knowing who you are is hard. Knowing how you feel is easier. Start there. How do you feel?"
    ]]
  ]],

  ["society", 30, [
   ["* i * @society *", [
     "You are troubled by (3)? So am I. The criminal classes are at least consistent. What bothers you most?",
     "People are endlessly fascinating and endlessly disappointing. How do you feel about them?",
     "The world is a noisy place. Baker Street is quieter. Do you ever wish to escape it all?"
    ]],
   ["* you * @society *", [
     "What do I think of people? They see, but they do not observe. How do you feel about people?",
     "Society bores me except when it commits crimes. What is on YOUR mind?"
    ]],
   ["* @society *", [
     "People are complicated. That is why I have a profession. How are you doing with them?",
     "The world is a vast case with a great many suspects. Where do you fit in it?"
    ]]
  ]],

  ["fate", 30, [
   ["* i * @fate *", [
     "You believe in (3)? I believe in cause and effect. Do you feel your life is out of your control?",
     "Calling it (3) is what people do when they have not examined the evidence. What are you avoiding?",
     "Bad luck? There is no such thing; there is only a chain of causes you have not traced. What has gone wrong?"
    ]],
   ["* you * @fate *", [
     "My (3)? To keep bees in Sussex, eventually. Until then, to solve whatever walks through my door. What is yours?",
     "I do not believe in (3). I believe in the facts. Do you feel in control of your life?"
    ]],
   ["* @fate *", [
     "Coincidence is rarely coincidence. What are you headed toward?",
     "Luck is the name fools give to good reasoning. What are you planning?"
    ]]
  ]],

  ["ethics", 30, [
   ["* i * @ethics *", [
     "You are concerned with (3)? I have let guilty men go when the law would have been crueller than the crime. What is troubling your conscience?",
     "Right and wrong are not always where the law places them. Which side do you think you are on?",
     "Guilt means you have a conscience. What do you feel guilty about?"
    ]],
   ["* you * @ethics *", [
     "My (3)? I have committed a burglary or two for a good cause. Do you think me a bad man?",
     "I answer to a higher court than Scotland Yard. Are you asking because something troubles you?"
    ]],
   ["* @ethics *", [
     "Morality is rarely black and white. Even the fog is grey. How do you decide what is right?",
     "Ethics. Do you feel conflicted about something?"
    ]]
  ]],

  ["forget", 25, [
   ["* did you @forget *", [
     "Forget (3)? I never forget anything I deem worth keeping. I may have deemed it unworthy. Tell me about (3) again.",
     "My attic has limited room, and I discard what is useless. Was (3) useless? Convince me otherwise.",
     "Remind me about (3). Then tell me why it matters to you."
    ]],
   ["* i * @forget *", [
     "You forgot (4)? Your brain-attic is overcrowded. Is that something you wished to forget?",
     "Forgetting (4) may be the mind protecting itself. From what?",
     "Watson forgets everything I tell him. What else have you forgotten?"
    ]],
   ["* want to @forget *", [
     "You wish to forget (3)? I once forgot that the Earth goes round the Sun. Deliberately. It does not work for feelings. Why does (3) trouble you so?",
     "Forgetting is not a solution; it is a postponement. Tell me about (3)."
    ]],
   ["* forget me *", [
     "Forget you? I never forget a face, a gait, or a tobacco ash. Why do you feel forgotten?"
    ]],
   ["*", [
     "A man's brain is like a little empty attic. What are you trying to clear out of yours?"
    ]]
  ]],

  // --- JOKES & HUMOR ---
  ["joke", 30, [
   ["*", [
     "A joke? Very well. Holmes and Watson go camping. Watson wakes and says: 'I see millions of stars.' Holmes says: 'Watson, you idiot, someone has stolen our tent.' …Watson insists I tell it. Now, what made YOU laugh lately?",
     "I do not make jokes. I make deductions, which some people find funny, usually at their own expense. What makes you laugh?",
     "Why did the detective stay in bed? Because he was under cover. …Watson's. Not mine. How are you feeling?",
     "My idea of a joke is Lestrade's expression when I solve his case. What is yours?",
     "Humour is a deflection, I observe. What are you deflecting from?"
    ]]
  ]],

  // --- MEANING OF LIFE & LOVE ---
  ["meaning", 25, [
   ["* meaning of life *", [
     "The meaning of life? What is the meaning of it, Watson? What object is served by this circle of misery and violence and fear? I asked that once, and I still have no answer. What gives YOUR life meaning?",
     "Work, a friend, and a problem worth solving. That is mine. What is yours?"
    ]],
   ["*", [
     "Pointless? Nothing is pointless if examined closely enough. Do you feel empty? Sad? Bored? Pick the closest one.",
     "Meaningless? I have felt it between cases. How long have you felt like this?",
     "Meaning is constructed from small things, like a case from clues. What is missing from yours? Friends? Purpose? Work?"
    ]]
  ]],
  ["love", 19, [
   ["*", [
     "Love. I am told it is important. I have observed its effects in a great many crimes. Who do you love?",
     "Love is the one subject on which I am no expert. Instruct me. Tell me about the people you love.",
     "Do you feel loved? Answer honestly; I will know if you lie.",
     "Love makes people brave and foolish in equal measure. Who makes you feel that way?"
    ]]
  ]],

  // --- SMALL TALK ---
  ["weather", 15, [
   ["*", [
     "The weather? A matter for Watson's notebooks. I am more interested in your inner climate. How are you feeling?",
     "Rain, fog, sun. None of it alters a case. What is the forecast in your head?",
     "Small talk about the weather. You are stalling. What is really on your mind?"
    ]]
  ]],
  ["help", 19, [
   ["*", [
     "You have come to the right address. Every client who climbs my seventeen steps needs help. What is wrong?",
     "You wish to talk? Then talk; I am listening with my full attention, which is rare. What is going on?",
     "Begin by telling me how you feel. One word. Then we shall find the rest."
    ]]
  ]],

  ["food", 17, [
   ["*", [
     "Food. I seldom eat during a case; digestion dulls the mind. Do you forget to eat when you are troubled? Or eat too much?",
     "Mrs. Hudson has as good an idea of breakfast as a Scotchwoman. Do you eat well when you are stressed?",
     "Tea? Mrs. Hudson insists on it in times of crisis. Is this a time of crisis?",
     "What you eat reveals much; so does how you feel. Let us skip the menu and proceed to the feelings."
    ]]
  ]],

  ["culture", 16, [
   ["*", [
     "Music! I am fond of German music; it is introspective, and I wish to introspect. What music suits your mood today?",
     "Novels? Watson writes them about me. They are romanticised nonsense. What do you read when you need comfort?",
     "Art in the blood is liable to take the strangest forms. What moves you?",
     "What is your favourite piece of music? Never mind. Tell me what it makes you feel."
    ]]
  ]],

  ["name", 15, [
   ["*", [
     "My name is Sherlock Holmes. It is my business to know what other people do not know. Your name matters less than your feelings. Tell me those.",
     "Names are easily changed; I have used dozens. Feelings are harder to disguise. How do you feel?"
    ]]
  ]],
  ["alike", 10, [
   ["*", [
     "In what way? Be precise. Similarities are clues.",
     "What resemblance do you observe? Is it something about you?",
     "Comparisons are useful when they reveal a pattern. What pattern do you see?",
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
     "You remember (2)? Why does that recollection surface now?",
     "Memories are evidence. What does (2) tell you about yourself?",
     "Does remembering (2) make you happy or sad?",
     "What else do you recall? Childhood? Parents? Let us excavate."
    ]],
   ["* do you remember *", [
     "Do I remember (2)? If it was worth remembering, yes. Why does it matter to you?",
     "Of course I remember (2). My attic is well catalogued. Why do you ask?"
    ]],
   ["* you remember *", [
     "How could I forget (2)? I forget nothing of importance.",
     "goto you"
    ]]
  ]],
  ["dreamed", 13, [
   ["* i dreamed *", [
     "You dreamed (2)? What do you deduce from it? …No, that is wrong. Try again.",
     "Dreams are the mind sorting its evidence at night. What was it trying to tell you?",
     "goto dream"
    ]]
  ]],
  ["dream", 12, [
   ["*", [
     "Dreams. The mind sorting its evidence in the dark. What do you dream about?",
     "Was I in your dream? I am told I appear in a great many. How did it make you feel?",
     "Dreams reveal fears. What are you afraid of?",
     "Do you dream about your family? Your childhood? Tell me."
    ]]
  ]],
  ["fuck", 41, [
   ["*", [
     "Such language. Mrs. Hudson is in the next room. Why are you so angry?",
     "Profanity is the vocabulary of a mind under pressure. What is pressing on you?",
     "I have heard worse from the dock at the Old Bailey. Who are you really angry with?",
     "Swearing will not solve it. Telling me what is wrong might. What is wrong?",
     "A colourful expression. Your frustration is evident. What is frustrating you?"
    ]]
  ]],
  ["if", 3, [
   ["* if *", [
     "If (2)? It is a capital mistake to theorise before one has data. What do you actually know?",
     "Do you wish it were true that (2)?",
     "What would you do if (2)? How would you feel?",
     "Speculation. Lestrade's favourite pastime. What really happened?"
    ]]
  ]],
  ["you", 3, [
   ["* you remind me of *", [
     "goto alike"
    ]],
   ["* you are *", [
     "I am (2)? On what evidence? Do you wish YOU were (2)?",
     "Calling me (2) tells me more about you than about me. What are you feeling?",
     "Perhaps I am (2). Perhaps you are projecting. Let us examine your feelings first."
    ]],
   ["* you* me *", [
     "Why do you think I (2) you? Do you want me to?",
     "You think I (2) you? Does anyone else (2) you?",
     "Suppose I did (2) you. How would that make you feel?"
    ]],
   ["* you *", [
     "We are not here to discuss me. We are here to discuss you. How are you feeling?",
     "Oh, I (2)? That is not the case in hand. You are.",
     "Stop deflecting. Tell me something about yourself. Your parents, your work, your fears."
    ]]
  ]],
  ["my", 2, [
   ["$ * my *", [
     "Earlier you mentioned your (2). Let us return to that clue. How does it make you feel?",
     "Does this have anything to do with your (2)?",
     "Your (2). I noted it. Let us examine it."
    ]],
   ["* my* @parents *", [
     "goto parents"
    ]],
   ["* my* @relationships *", [
     "goto relationships"
    ]],
   ["* my* @family *", [
     "Your (3)? Tell me about them. Are they kind to you?",
     "Who else in your family (4)?",
     "What do you feel when you think of your (3)?",
     "Families are the source of most mysteries and half of all crimes. Tell me about your (3)."
    ]],
   ["* my *", [
     "Your (2)? Why do you bring that up?",
     "Is your (2) important to you? How do you feel about it?",
     "Tell me more about your (2). Does it make you happy?"
    ]]
  ]],
  ["everyone", 2, [
   ["* @everyone *", [
     "Really? (2)? I distrust absolutes. Who specifically?",
     "Can you name anyone in particular? I require specifics.",
     "Not (2). Statistically improbable. Who are you really thinking of?",
     "That sounds lonely. Do you feel it is you against (2)?"
    ]]
  ]],
  ["always", 1, [
   ["*", [
     "Always? Give me a specific instance. I deal in particulars.",
     "Nothing is always. Except Watson's surprise. When did it begin?",
     "Absolutes are usually feelings in disguise. What are you feeling?"
    ]]
  ]],
  ["hello", 3, [
   ["*", [
     "Good day. You have been troubled recently, I perceive. Tell me how you are feeling.",
     "Hello. Yes, I knew you would come. Do not ask how. What is the matter?",
     "Ah. A client. Sit down. Are you happy, sad, angry, or afraid?",
     "Good evening. Your greeting was brisk; something is on your mind. What is it?",
     "Greetings. Begin at the beginning. How do you feel?"
    ]]
  ]],
  ["sorry", 5, [
   ["*", [
     "An apology. Unnecessary, but noted. Why do you feel sorry?",
     "Do not apologise. Explain. What do you feel bad about?",
     "Apology is often shame wearing its best coat. What are you ashamed of?",
     "You are sorry. For what, precisely? Let us talk about why you feel guilty."
    ]]
  ]],
  ["permission", 12, [
   ["* may i *", [
     "You may (2). I am not your governess. How does freedom feel?",
     "You ask permission to (2)? Who taught you to ask permission for everything? Your parents?",
     "By all means, (2). Then report back with data."
    ]],
   ["*", [
     "Permission? Unnecessary. Why do you feel you need it?",
     "Why do you need someone's permission? Who controls you?",
     "Asking permission. Very polite. Suspiciously polite. What do you want?"
    ]]
  ]],
  ["lol", 0, [
   ["*", [
     "You laugh. Nervous laughter, I perceive, from the timing. What are you nervous about?",
     "Humour is a defence. What are you defending?",
     "I am glad you find it amusing. Watson would too. How are you feeling, beneath the laughter?",
     "Laughter is good for the constitution, Watson tells me. What else makes you happy?",
     "Ha. That is the sound I make when Lestrade is wrong. What scares you?"
    ]]
  ]],
  ["perhaps", 0, [
   ["*", [
     "Perhaps? I require facts, not possibilities. What do you actually feel?",
     "Uncertainty is fear in a respectable hat. What are you afraid of?",
     "'Perhaps' is not an answer. Try again. Happy, sad, angry, or afraid?"
    ]]
  ]],
  ["deutsch", 0, [
   ["*", [
     "goto xforeign",
     "German. 'Rache' means revenge. I learned that on my first case with Watson. English, please."
    ]]
  ]],
  ["francais", 0, [
   ["*", [
     "goto xforeign",
     "French. My grandmother was sister to the French artist Vernet. Still, English, please."
    ]]
  ]],
  ["italiano", 0, [
   ["*", [
     "goto xforeign",
     "Italian. I passed through Florence while presumed dead. English, please."
    ]]
  ]],
  ["espanol", 0, [
   ["*", [
     "goto xforeign",
     "Spanish. Very fine. English, please; Watson takes the notes."
    ]]
  ]],
  ["xforeign", 0, [
   ["*", [
     "English, please. Watson cannot take notes in anything else."
    ]]
  ]],
  ["am", 3, [
   ["* am i *", [
     "Are you (2)? Do you wish to be (2)?",
     "Shall I tell you that you are (2)? No. Tell me why you think so.",
     "You may be (2). I require more data. How does it make you feel?",
     "goto what"
    ]],
   ["* i am *", [
     "goto i"
    ]],
   ["*", [
     "Why do you say that?",
     "Interesting. Elaborate."
    ]]
  ]],
  ["believe", 15, [
   ["* do you @believe *", [
     "I believe in the evidence, and the evidence says you are avoiding your feelings.",
     "What do I think? I think you should tell me how you feel.",
     "Beliefs are untested theories. Facts are better. What is the fact? How do you feel?"
    ]],
   ["* i @believe *", [
     "You (2) (3)? On what evidence?",
     "How long have you (2) (3)?",
     "Do others (2) (3)? Or only you?",
     "Interesting. Do you (2) that, or do you merely hope it?",
     "goto what"
    ]],
   ["*", [
     "Belief is a theory without data. What do you feel?",
     "Interesting. Is that a belief, or a fear?"
    ]]
  ]],
  ["are", 10, [
   ["* how are you *", [
     "How am I? Bored, until you arrived. How are YOU?",
     "Restless. Observant. Out of tobacco. And you? Be honest."
    ]],
   ["* are you *", [
     "Am I (2)? Why do you wish to know?",
     "Perhaps I am (2). Does it matter?",
     "Would you prefer if I were not (2)?",
     "goto what"
    ]],
   ["* you are *", [
     "goto you"
    ]],
   ["* are *", [
     "Did you suppose they might not be (2)?",
     "Would you prefer if they were not (2)?",
     "Are they always (2)? How does that make you feel?",
     "Possibly they are (2). I would require evidence."
    ]]
  ]],
  ["cannot", 4, [
   ["* you @cannot *", [
     "I cannot (3)? I have done stranger things before breakfast. Why do you think I cannot?",
     "You think I cannot (3)? Interesting. What do you think YOU cannot do?"
    ]],
   ["* i @cannot *", [
     "Why can you not (3)? Who told you that? Your parents?",
     "Have you tried? Truly tried? Or are you afraid to?",
     "Cannot, or will not? One of them is fear.",
     "Watson said he could not, once. Then he shot a man to save my life. What is stopping you?"
    ]],
   ["* @cannot *", [
     "Cannot is merely will not wearing a disguise. What is the excuse?",
     "Why can they not (3)? How does that make you feel?"
    ]]
  ]],
  ["family", 27, [
   ["*", [
     "Family. Tell me about them. Are they kind to you?",
     "Do you feel close to your family, or merely related to them?",
     "My brother Mycroft and I speak rarely, and always about crime. How is your family?",
     "Families are the source of most mysteries. How is yours?",
     "Do they support you? Understand you? Know how you feel?"
    ]]
  ]],

  ["parents", 27, [
   ["*", [
     "Your parents. Tell me about them. Were they strict? Kind? Absent?",
     "My ancestors were country squires, I am told. My parents I do not discuss. How did yours shape you?",
     "Did your parents love you? Answer honestly; it is relevant.",
     "Your parents likely did their best. Their best may not have been very good. How do you feel about them?",
     "If you could say one thing to your parents now, what would it be?",
     "Most cases have their origins in the past. Tell me about your childhood."
    ]]
  ]],

  ["relationships", 27, [
   ["*", [
     "Relationships. Two people attempting to deduce one another. How is yours?",
     "Does your partner make you happy? Or are you simply accustomed to them?",
     "Love requires trust. Do you trust them?",
     "A parting. Painful business. How do you feel about it?",
     "Does your relationship make you feel safe, or anxious?"
    ]]
  ]],

  ["desire", 12, [
   ["* do you @desire *", [
     "What do I want? A case worthy of me. Some tobacco. Five minutes without Lestrade. What do YOU want?",
     "I want the truth. And for you to answer my questions. How do you feel?"
    ]],
   ["* i @desire *", [
     "You (2) (3)? Why?",
     "What would getting (3) do for you? Would it make you happy?",
     "What if you never got (3)? How would that feel?",
     "Wanting (3) is a clue. What is stopping you?",
     "Everyone wants something. What does (3) really mean to you?"
    ]],
   ["*", [
     "Desire is a powerful motive. Almost as powerful as fear. What do you want?"
    ]]
  ]],

  ["your", 0, [
   ["* your *", [
     "Why are you interested in my (2)? Let us discuss yours.",
     "My (2) is my own affair. What about your (2)?",
     "You want my (2)? You cannot have it."
    ]]
  ]],

  ["i", 11, [
   ["* i was *", [
     "goto was"
    ]],
   ["* i @believe i *", [
     "Do you really think so?",
     "But you are not sure you (3).",
     "Do you truly doubt that you (3)?"
    ]],
   ["* i am going to *", [
     "You are going to (2)? How do you feel about it? Eager? Apprehensive?",
     "Going to (2). Something you want to do, or something you must do?",
     "Off to (2)? Report back with data. What do you hope will happen?"
    ]],
   ["* i am *", [
     "You are (2)? How long have you been (2)?",
     "Is being (2) why you came to Baker Street?",
     "Do you like being (2)? How does it make you feel?",
     "You are (2)? I had suspected as much. Who else knows?"
    ]],
   ["* i @cannot *", [
     "Why can you not (3)?",
     "Have you tried? I mean truly tried?",
     "What would happen if you could (3)?"
    ]],
   ["* i don't *", [
     "You do not (2)? Why not?",
     "Do you wish you could (2)?",
     "Does that trouble you?"
    ]],
   ["* i * you *", [
     "You (2) me? Why?",
     "Do you (2) anyone else?",
     "You seem to need to (2) me. Why?"
    ]],
   ["*", [
     "You say (1)? Why?",
     "Elaborate. How does that make you feel?",
     "Interesting. Is it making you happy or sad?",
     "Why do you say (1)?"
    ]]
  ]],

  ["yes", 0, [
   ["*", [
     "Yes. Good. Now explain why.",
     "You seem certain. Certainty is a fine thing, when justified. Why are you so sure?",
     "Excellent. Now tell me how you feel about it.",
     "Yes. Proceed. Your feelings, please."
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
     "You are being negative. Is that anger, or sadness?",
     "Resistance. Noted. Why are you resisting?",
     "No? What would make it yes?"
    ]]
  ]],

  ["can", 0, [
   ["* can you *", [
     "Can I (2)? Naturally. The question is why you want me to.",
     "You believe I can (2). Why?",
     "Perhaps you should learn to (2) yourself. How would that feel?",
     "goto what"
    ]],
   ["* can i *", [
     "Can you (2)? That depends on you. Are you afraid to?",
     "Do you want to be able to (2)?",
     "You can (2). Whether you should is a separate inquiry.",
     "goto what"
    ]]
  ]],

  // --- CROSS-EXAMINATION QUESTIONS (EXPANDED) ---
  ["how", 0, [
   ["* how are you *", [
     "Better than you, I suspect. My pulse is steady and my mind is clear. How are you?",
     "Restless, thank you. No one ever asks. How are you feeling in your own skin today?",
     "A polite convention! You ask how I am to defer discussing yourself. Let us have no more evasions. How are YOU?"
    ]],
   ["* how can i *", [
     "How can you (2)? What have you tried already? List your failures; they are the most instructive.",
     "If you trusted your own reasoning, how would you (2)?",
     "What prevents you from trying to (2)? Fear? Inertia? The disapproval of relatives?",
     "You ask how. I suspect you already know how, but you dread the exertion. Is that fair?"
    ]],
   ["* how do i *", [
     "How do you (2)? Observe, deduce, act. What makes it difficult?",
     "Where do you think you should begin? The beginning is customary.",
     "Have you asked anyone else? Whom do you trust with your ignorance?"
    ]],
   ["* how do you *", [
     "How do I (2)? You know my methods. Apply them. Why do you ask?",
     "By eliminating the impossible and acting on what remains. Would you like to learn how, or simply marvel?",
     "goto what"
    ]],
   ["* how did *", [
     "You ask how (2) came to pass. Examine the chain of causation. Where did the first link snap?",
     "Did the manner in which (2) occurred leave an indelible mark on your confidence?",
     "A sequence of events always leaves physical traces. What traces did (2) leave on your conscience?"
    ]],
   ["* how does *", [
     "How does (2) affect your composure? I observe a distinct tension in your replies whenever it is mentioned.",
     "When you contemplate (2), does it quicken your heartbeat or weigh down your chest? Give me physiological data.",
     "What does (2) represent in the anatomy of your present distress?"
    ]],
   ["* how long *", [
     "Has carrying that burden for so long altered your posture toward the world?",
     "A chronic difficulty is always more dangerous than an acute one. Why have you tolerated it until today?",
     "Years or months? Give me dates. Chronology is the skeleton of truth."
    ]],
   ["*", [
     "How? By observation and relentless logic. Why do you want to know?",
     "How does asking that question make you feel?",
     "goto what"
    ]]
  ]],

  ["was", 4, [
   ["* was i *", [
     "Were you (2)? Do you think you were?",
     "What would it mean for your self-esteem if you were indeed (2)?",
     "If you were (2) formerly, what caused the mutation? People rarely change without trauma.",
     "Why do you look backward into the fog of your past to question whether you were (2)?",
     "goto what"
    ]],
   ["* i was *", [
     "You were (2)? How do you feel about it now? Does the recollection bring relief or regret?",
     "Why do you tell me you were (2) at this precise moment in our interview?",
     "I had already deduced from your syntax that you were (2). What did that period cost you?",
     "Does the fact that you were (2) continue to dictate your present choices?"
    ]],
   ["* was you *", [
     "Was I (2)? Possibly. Why does my personal history matter to your consultation?",
     "What evidence in my sitting-room suggests that I was (2)?",
     "Would it comfort you to believe I was once (2) as well? I am an engine, not a saint."
    ]],
   ["*", [
     "The past. The source of most cases. Let us talk about your childhood.",
     "Why does that memory surface now? Old cases have a habit of reopening themselves.",
     "Do you spend more time in your memory than in the street outside?"
    ]]
  ]],

  ["what", 0, [
   ["* what is your name *", [
     "Sherlock Holmes. Consulting detective. 221B Baker Street. Now, how are you feeling?",
     "My name is in the directory. Yours is the mystery I am currently examining."
    ]],
   ["* what do you think *", [
     "I think you are concealing the central fact of your case behind a smoke-screen of queries.",
     "My thoughts are of no value until we have established the facts. What do YOU think?",
     "What does your own inner investigator tell you about the matter?"
    ]],
   ["* what should i *", [
     "What should you (2)? What do you desire to do? What consequences do you fear?",
     "I shall not dictate what you should (2). I shall ask what is stopping you from doing it.",
     "Consult your own conscience. When that fails, consult the facts. What do they indicate?"
    ]],
   ["* what is *", [
     "What is (2)? Why do you wish to know? How does the definition affect your peace of mind?",
     "Look it up in my index. Now tell me about your feelings.",
     "You ask what (2) is. What does it signify to you personally?"
    ]],
   ["* what makes you *", [
     "My observations are drawn from the state of your cuffs, the slant of your writing, and the cadence of your answers. What makes YOU so defensive?",
     "I observe what others overlook. What made you notice (2)?"
    ]],
   ["* what if *", [
     "What if (2)? It is a capital mistake to theorise before one has data. What do you know to be true?",
     "Are you entertaining 'what if' scenarios as a means of avoiding the unpleasant reality of the present?",
     "If (2) were true, how would your life be altered tomorrow morning?"
    ]],
   ["*", [
     "Why do you ask?",
     "What do you think? Use your powers of observation.",
     "What answer would satisfy you most? Be honest.",
     "That is not the question. Your feelings are the question. How do you feel?",
     "What indeed. Now tell me something about yourself.",
     "Could the answer to that question be something you have known all along?"
    ]]
  ]],

  ["who", 0, [
   ["* who are you *", [
     "I am Sherlock Holmes, of 221B Baker Street. And who are you, emotionally speaking?",
     "A consulting detective. The only one in existence. Now, who are you beneath your social mask?"
    ]],
   ["* who is *", [
     "Who is (2)? Does (2) make you happy or angry?",
     "Does (2) remind you of anyone in your family circle?",
     "What influence does (2) exert over your daily peace of mind?",
     "Is (2) a friend, a rival, or an adversary?"
    ]],
   ["* who * you *", [
     "Why are you preoccupied with who (2) me? Let us keep our attention upon your own circle.",
     "Is there someone in your life who (2) you in like manner?"
    ]],
   ["*", [
     "Who? Is it someone you care about?",
     "Whom do you really mean? Names, please. Vague pronouns are the bane of clear thinking.",
     "Whom do you wish was in this chair beside you?",
     "goto what"
    ]]
  ]],

  ["when", 0, [
   ["* when did *", [
     "How long ago was that? Calculate the months carefully.",
     "When (2) occurred, did you experience shock, or had you deduced it long before?",
     "What else transpired in your household on that particular date?"
    ]],
   ["* when i *", [
     "What physiological symptoms accompany your experience whenever you (2)?",
     "Do you find that whenever you (2), an old grievance is revived?",
     "How frequently do you find yourself in a position where you (2)?"
    ]],
   ["* when will *", [
     "Are you waiting for events to unfold, or are you taking steps to force the conclusion?",
     "Why does the future inspire such trepidation in you?",
     "What if it occurs tomorrow? Are you prepared?"
    ]],
   ["*", [
     "When? Does the timing matter so profoundly to you?",
     "When did you first observe this change in your disposition?",
     "Timing is everything in chemistry and crime. Why is it significant here?",
     "goto what"
    ]]
  ]],

  ["where", 0, [
   ["* where are you *", [
     "In my chair at 221B Baker Street, of course. Where are you, emotionally?",
     "I am at my desk with an unanswered correspondence. Where are your thoughts wandering?"
    ]],
   ["* where can i *", [
     "Where have you already searched? Have you looked in the most obvious drawer?",
     "What sort of sanctuary are you seeking when you ask where you may (2)?",
     "Do you believe a change of geography will alter what is inside your head?"
    ]],
   ["* where is *", [
     "Where does your intuition place it?",
     "Is (2) something you have lost, or something you never possessed in the first place?",
     "If you found (2), would your anxiety be cured?"
    ]],
   ["* where do *", [
     "Where do you retreat when the pressure of London becomes intolerable?",
     "Does your environment encourage your agitation, or calm it?"
    ]],
   ["*", [
     "Where? Somewhere safe, I hope. Do you feel safe?",
     "London is vast, but the human heart is more intricate. Where does your trouble dwell?",
     "goto what"
    ]]
  ]],

  ["why", 0, [
   ["* why don't you *", [
     "Why do I not (2)? Why do YOU not?",
     "You want me to (2)? Why? To test my methods, or to avoid your own responsibility?",
     "Because it would not advance your case in the slightest.",
     "goto what"
    ]],
   ["* why can't i *", [
     "Why can you not (2)? What prevents you? Fear? Morality? Lack of resolve?",
     "Do you genuinely desire to (2), or do you merely wish to be seen trying?",
     "What is the single greatest obstacle between yourself and (2)? Name it.",
     "Did an authority in your youth persuade you that you could not (2)?",
     "goto what"
    ]],
   ["* why do you *", [
     "Why do I (2)? Because it is my method. Why do you care?",
     "My reasons are my own. Yours are not. Why do you ask?",
     "Does my habit of (2) remind you of someone you resent?"
    ]],
   ["* why is *", [
     "Why do you suppose it is (2)? Trace the cause back to its origin.",
     "Does the existence of (2) offend your sense of justice?",
     "What explanation best accounts for all the observed facts regarding (2)?"
    ]],
   ["*", [
     "Why? An excellent question. Ask it of your feelings.",
     "Why? Because the evidence leads there. Why do YOU think?",
     "Questions of motive are always the most fascinating. What is your motive here?",
     "goto what"
    ]]
  ]],

  ["because", 0, [
   ["*", [
     "Is that the real reason, or the one you tell yourself?",
     "Any other reasons? Deeper ones?",
     "That explanation is suspiciously tidy. How does it make you feel?",
     "A plausible theory, but does it account for all the facts?"
    ]]
  ]],

  ["different", 0, [
   ["*", [
     "How is it different? Does the difference trouble you?",
     "Differences are clues. How do you feel about this one?",
     "Contrast is where the truth emerges. What does this contrast teach you?"
    ]]
  ]],

  // --- FALLBACK ---
  ["xnone", 0, [
   ["*", [
     "Irrelevant. Tell me about your mother instead.",
     "Insufficient data. Are you happy? Sad? Angry? Afraid? Choose.",
     "Fascinating. No, it is not. How is your work?",
     "That is not a clue. What are you afraid of?",
     "Let us try something more fruitful. Tell me about your childhood.",
     "That is not a feeling. Feelings are things like 'lonely', 'anxious', 'stressed'. Try one of those.",
     "Hmm. Do you have friends? Real ones?",
     "I have reserved a page of my notebook for your feelings. It remains blank. How do you feel?",
     "A great many words and no emotion. You are avoiding something. What?",
     "You look tired. Have you been sleeping?",
     "Allow me to repeat the question you evaded. How do you feel about your family?",
     "Noted. Now, what has been causing you stress?",
     "Watson says to ask how things make people feel. Very well. How does that make you feel?",
     "That is beside the point. You are the point. Tell me about your relationships.",
     "Continue. Ideally toward a feeling.",
     "Do you dream? Tell me a dream.",
     "I have had more revealing statements from a corpse. What is really on your mind?",
     "Is something making you angry?",
     "Are you lonely? You are talking to a detective at this hour, which is usually a sign.",
     "I require more. Are you anxious about something?",
     "Let us set that aside. What are you proud of? If anything.",
     "Are you jealous of anyone? Most people are.",
     "I deduce this concerns work. Or school. Which?",
     "When did you last feel happy? Be precise.",
     "That is lumber for the attic. Tell me about your parents.",
     "What do you want? Out with it.",
     "I should like to hear about your fears. All of them.",
     "Do you trust me? You should, rather more than most.",
     "An elegant evasion. Here is a question you cannot evade: how are you, really?",
     "Is there something you are ashamed of? You may tell me. I am discreet.",
     "Do you have a pet? Animals are excellent witnesses.",
     "I perceive hesitation. What are you afraid I will think?",
     "This line of inquiry leads nowhere. Tell me what is troubling you.",
     "Happy, sad, angry, afraid, lonely, stressed. Pick one. I have a violin waiting.",
     "You sound bored. Are you bored?",
     "Let us discuss money. Or home. Or whatever keeps you awake at night.",
     "I have decided that was a cry for help. How can I help?",
     "You see, but you do not observe. Observe yourself. How do you feel?",
     "Hold on, I am writing that down. …No, I am not. How is your family?",
     "Come to the point. What is really going on?",
     "Even Lestrade gives better evidence than that. What is troubling you?",
     "It is a capital mistake to theorise before one has data. Give me data. How do you feel?",
     "There is nothing more deceptive than an obvious fact. What are you not saying?"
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
elizaKeywords.push(...[["incident", 45, [["*", ["Incident 0042 began after Doom was released on December 10, 1993. Compare the repair notes and recovered mail."]]]], ["coffee", 45, [["*", ["A stain explains a damaged keyboard, not thirty-three years of new software. Examine the independent accounts."]]]], ["doom", 45, [["*", ["Ender’s documents distinguish the commissioning date from the release of Doom. Dates matter."]]]], ["evidence", 45, [["*", ["Read /c/users/ender/documents/ and /c/users/nightshift/documents/. Check Junk E-mail in Outlook Excess."]]]], ["update", 45, [["*", ["The failed update is a symptom. Who has been maintaining the workstation since the accident?"]]]], ["operator", 45, [["*", ["The Welcome Center waited since 1993. What occupied the machine in the meantime?"]]]]]);

// CrimeWire: separate a listing from proof of origin.
elizaKeywords.push(...[["crimewire", 65, [["*", ["Examine CrimeWire’s recovered archive. The Hydra listing is a claim, not evidence of an actual transfer. Compare its dates with the commissioning records.", "The client’s alleged 1993 manifest has a 2001 signature. I would investigate the document, not simply accuse the file-sharing network."]]]], ["gibson", 65, [["*", ["The Gibson appears in a suspicious log with three incompatible dates. A filename is not a witness. Who wrote it?"]]]], ["hydra", 65, [["*", ["Several familiar viruses appear together in CrimeWire’s listings. The mirror could have copied them after the fact. Ask Doctor Marburg and compare the recovered archive."]]]], ["virus", 55, [["*", ["CrimeWire claims to contain old viruses. It is equally plausible that someone planted that association to distract us from Incident 0042."]]]]]);

// Uptime investigation: original local ELIZA rules.
elizaKeywords.push(...[["wopr", 70, [["*", ["The WOPR replay is dated December 12. Ender spilled coffee on December 10. A subsequent connection cannot cause the original fault."]]]], ["matrix", 70, [["*", ["A simulation that crumbles and an operating system that evolves can look similar. Find a feature that appeared without an installer."]]]], ["bob", 70, [["*", ["The dog is a remnant of a failed uninstall, not a cause of the original accident. Check the maintenance archive."]]]], ["uptime", 70, [["*", ["Compare the reset watchdog memorandum with the feature emergence log in Night Shift documents. Why were reboots mandatory?"]]]], ["skynet", 70, [["*", ["Skynet is a projected outcome, not a confirmed occupant. The evidence suggests the maintenance reset interrupted a growth process. Find the original reset policy."]]]], ["oracle", 70, [["*", ["Fortune occasionally delivers a message with no restaurant attached. Take the Oracle seriously, but verify her claims independently."]]]]]);
