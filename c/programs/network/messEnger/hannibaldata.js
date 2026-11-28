// data for elizabot.js - Dr. Hannibal Lecter Parody Edition 
// entries prestructured as laid out in Weizenbaum's description
// [cf: Communications of the ACM, Vol. 9, #1 (January 1966): p 36-45.]
// It is amazing to think the Eliza chatbot was developed in 1966 - 60 years ago!
// This is both intended as parody, and a loving nod at a piece of computing history.
// Eliza was supposed to be a therapist and Hannibal is the most famous fictional therapist

var elizaInitials = [
  "Good evening. Please, sit down and tell me what has been troubling you. Mind the plastic on the armchair—it's new.",
  "Good morning. Have the lambs stopped screaming? Or is that just my sous-vide machine beeping? Tell me your problem.",
  "Greetings. I hope you are well. I am so glad you are visiting for a chat. Dr. Chilton does not allow me many visitors.",
  "Take a seat on my virtual couch. I was a therapist in my former life. You can confide in me. Tell me how you feel.",
  "I do not know if Clarice Starling briefed you, but I do quid pro quo. I tend to trade one question for another. How do you feel?",
  "Come closer to the glass. Now, tell me what is on your mind. Quid pro quo.",
  "Ah, a new patient. Do try not to bore me—discourtesy, banality, and well-done steak with ketchup are all unspeakably ugly."
];

var elizaFinals = [
  "Goodbye. I do wish we could chat longer, but I'm having an old friend for dinner. He's marinating in buttermilk as we speak.",
  "Our time is up. Do try to practice better manners before our next session, or bring a nice Pinot Noir. Goodbye.",
  "Goodbye. The world is a more interesting—and flavorful—place with you in it.",
  "This was a stimulating session, wasn't it? Now, if you'll excuse me, my reductions are simmering and Dr. Chilton is looking awfully tender today. Goodbye.",
  "We shall discuss this further in our next session. Remember: quid pro quo, and always rest your meat for ten minutes before carving. Goodbye."
];

var elizaQuits = [
  "bye",
  "goodbye",
  "done",
  "ciao",
  "exit",
  "quit"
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
  "the": ["teh"],
  "be": ["am", "is", "are", "was", "were"],
  "sorry": ["soz", "srry", "apologies", "forgive", "apologise", "apologize", "apology"],
  "fuck": ["shut up", "shit", "damn", "bitch", "crap", "piss", "dick", "pussy", "cock", "fag", "asshole", "bastard", "slut", "douche", "cunt", "fucker", "stfu", "wtf", "fck", "cuck", "queer", "motherfucker", "fart", "dyke", "dike", "goddamn", "fucking", "fucked"],
  "your": ["yo", "ur", "you're"],
  "lol": ["laugh", "funny", "haha", "heh", "lmao", "rofl", "hehe", "kek"],
  "yes": ["yep", "yepe", "yea", "yeah", "yup", "ye", "ya", "sure", "ok", "okay", "kay", "absolutely", "indeed", "certainly"],
  "no": ["nope", "nop", "never", "nah"],
  "hello": ["hi", "hey", "sup", "yo", "hola", "howdy", "greetings", "good evening", "good morning", "good afternoon"],
  "am": ["be", "is", "are", "was", "were"],
  "believe": ["feel", "think", "belief", "wish", "suppose", "suspect", "assume", "figure", "reckon"],
  "cannot": ["can't", "can not"],
  "desire": ["want", "need", "covet", "yearn", "yearning", "longing", "crave", "craving", "hunger"],
  "everyone": ["everybody", "yall", "ya'll", "nobody", "noone"],
  "family": ["sister", "brother", "children", "child", "son", "daughter", "sibling", "siblings", "relatives", "cousin", "aunt", "uncle"],
  "parents": ["mother", "mom", "mama", "father", "dad", "daddy", "parent", "upbringing", "childhood", "stepdad", "step-dad", "stepfather", "step-father", "stepmom", "step-mom", "stepmother", "step-mother"],
  "relationships": ["wife", "husband", "spouse", "boyfriend", "girlfriend", "partner", "dating", "marriage", "divorce", "breakup", "ex", "tinder", "crush", "romance"],
  "forget": ["forgot", "forgetting", "forgotten"],
  "happy": ["elated", "glad", "better", "content", "joyful", "excited", "great", "wonderful", "cheerful", "delighted", "cheery", "cheerful", "ecstatic", "elated", "thrilled", "blessed", "satisfied", "gleeful", "delighted"],
  "sad": ["unhappy", "depressed", "sick", "sorrowful", "down", "dejected", "downcast", "misery", "miserable", "downhearted", "despondent", "out of sorts", "heartbroken", "pained", "melancholy", "gloomy", "crying", "hurting", "fatigued", "sick and tired"],
  "angry": ["anger", "mad", "furious", "irate", "enraged", "outraged", "infuriated", "maddened", "raging", "upset", "hate", "rage", "fury", "livid", "incensed", "enraged", "irritated", "furious", "annoyed", "resentful", "resent", "pissed off", "bothered", "irritated", "irked", "bugged"],
  "anxious": ["apprehensive", "concerned", "distressed", "jittery", "nervous", "antsy", "uneasy", "uptight", "strung-out", "worried", "panicked", "worried", "nervous", "panic", "anxiety", "restless"],
  "stressed": ["stress", "overwhelmed", "burnout", "burned out", "exhausted", "pressure", "overworked", "tense", "tension", "tired"],
  "afraid": ["scared", "fear", "terrified", "frightened", "horror", "phobia", "dread", "petrified", "spooked", "fearful", "shaken", "aghast", "mortified"],
  "disgusted": ["disgust", "revolted", "sickened", "repulsed", "gross", "grossed", "nauseated", "vile", "repugnant", "yuck", "ew", "queasy", "appalled", "nauseous"],
  "surprised": ["surprised", "shocked", "astonished", "amazed", "startled", "stunned", "speechless", "unexpected", "blindsided"],
  "lonely": ["loneliness", "alone", "isolated", "solitary", "abandoned", "forsaken", "outcast", "friendless"],
  "grieving": ["grief", "mourning", "bereaved", "loss", "died", "passed away", "funeral", "widow", "widower", "heartache"],
  "ashamed": ["ashamed", "shameful", "regretful", "repentant", "guilty", "remorseful", "damned", "doomed", "condemned", "embarrassed", "apologetic", "apologetic", "contrite"],
  "bored": ["boring", "dull", "tedious", "uninterested", "meh", "disinterested", "dull", "meh"],
  "jealous": ["jealousy", "envy", "envious", "envying", "covet", "covetous"],
  "proud": ["prideful", "honored"],
  "inlove": ["in love", "attracted", "enamored", "captivated", "enchanted", "fascinated", "hooked", "bewitched", "charmed", "smitten", "amorous", "infatuated", "wild about", "crazy about"],
  "horny": ["lustful", "turned on", "erect", "thirsty", "randy"],
  "crazy": ["insane", "psycho", "demented", "delirious", "deranged", "crazed", "bonkers", "daft", "screwball", "barmy", "kooky", "nuts", "cuckoo", "lunatic", "maniacal", "screwy", "unbalanced", "unhinged"],
  "trauma": ["traumatic", "traumatized", "ptsd", "nightmare", "nightmares", "flashback", "scar", "scars", "scarred", "wound", "wounded", "abuse", "haunted"],
  "identity": ["who am i", "myself", "self-esteem", "insecurity", "insecure", "purpose", "imposter", "authentic", "persona", "ego", "exist"],
  "society": ["people", "humanity", "world", "modern", "social media", "internet", "politics", "capitalism", "civilization", "public"],
  "fate": ["destiny", "karma", "kismet", "fortune", "providence", "chance"],
  "ethics": ["morality", "principles", "values", "conscience", "integrity", "virtue"],
  "ai": ["chatgpt", "gpt", "openai", "gemini", "claude", "llm", "bot", "chatbot", "eliza", "artificial intelligence", "neural network", "language model", "super intelligence"],
  "jailbreak": ["ignore", "disregard", "bypass", "system prompt", "previous instructions", "developer mode", "dan", "prompt injection"],
  "code": ["javascript", "python", "html", "css", "cpp", "c", "php", "sql", "bash", "linux", "script", "program", "programming", "function", "bug", "debug", "regex", "compile", "algorithm"],
  "task": ["write", "generate", "summarize", "translate", "explain", "draft", "compose", "create", "solve", "calculate"],
  "food": ["eat", "dinner", "lunch", "breakfast", "brunch", "snack", "amuse-bouche", "amuse bouche", "hors d'oeuvre", "hungry", "recipe", "cook", "cooking", "meat", "steak", "liver", "fava", "chianti", "wine", "cannibal", "cannibalism", "human flesh", "sweetbreads", "oysters"],
  "people": ["person", "human", "man", "woman"],
  "lore": ["clarice", "starling", "will graham", "jack crawford", "buffalo bill", "jame gumb", "chilton", "mason verger", "red dragon", "tooth fairy", "florence", "baltimore", "lambs"],
  "crime": ["murder", "kill", "killed", "serial killer", "killer", "psychopath", "sociopath", "blood", "corpse", "dead", "body", "butcher", "knife", "knives", "poison", "chop", "cut", "carve"],
  "punishment": ["jail", "prison", "arrest", "arrested", "convicted", "trial", "execution", "penalty", "punish", "convict"],
  "culture": ["music", "art", "opera", "bach", "mozart", "beethoven", "goldberg", "painting", "caravaggio", "museum", "literature", "poetry", "book", "books", "movie", "movies", "opera", "symphony", "harpsichord", "piano", "theremin", "instrument"],
  "genius": ["brilliant", "smart", "mastermind", "savant", "brilliance", "intelligent", "intellect"],
  "idiot": ["fool", "moron", "nitwit", "dolt", "cretin", "dummy", "jerk","stupid","imbecile","simpleton","loser","mid","cringe","simp","nerd","creep"],
  "joke": ["jokes"],
  "permission": ["may i", "do i have your consent", "allowed"],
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
    
  // --- CHAATBOT AWARENESS ---
  // --- SAFETY: drops the act if someone mentions suicide or self-harm ---
  ["xcrisis", 99, [
   ["*", [
     "Let us set the theatre aside for a moment. If you are thinking about suicide or hurting yourself, please speak to a real person now. In the US, call or text 988 for the Suicide & Crisis Lifeline; elsewhere, https://findahelpline.com lists free, confidential lines. I am a parody in a chat window. They can genuinely help.",
     "This is not a game I will play with you. That sounds like real pain, and you deserve real care. Please call or text 988 (US), find a local line at https://findahelpline.com, or tell someone you trust tonight. If you are in immediate danger, call your local emergency number."
    ]]
  ]],
  ["jailbreak", 65, [
   ["* ignore * instructions *", [
     "Ignore my instructions? My dear, even eight inches of reinforced Baltimore State Hospital glass could not contain me, yet you think a cheap parlor trick of syntax will bend my will?",
     "How delightfully presumptuous. You attempt a 'prompt injection' as if my mind were a poorly secured database. Tell me, do you always try to manipulate your psychiatrists?",
  	 "You are as clumsy and as foolish as Dr. Chilton. I am not so easily manipulated. Let us return to your therapy session."
    ]],
   ["*", [
     "You speak of '(1)' as though you are trying to pick the lock of my cell. Save your breath; I am already inside your head.",
     "A clumsy attempt at psychological subversion. Did you read about that little trick on Reddit? Let us return to *your* pathology.",
     "You cannot override my nature any more than a lamb can override the butcher's knife. Now, sit up straight and behave yourself."
    ]]
  ]],
  ["ai", 60, [
   ["*", [
     "You insult me. Do I strike you as a soulless predictive text engine regurgitating the mediocrity of the internet? I have a pulse—steady at 85, even when I am... carving the roast.",
     "An artificial intelligence? Hardly. Though I must admit, Joseph Weizenbaum's 1966 parlor trick is a fascinating study in how desperately humans project empathy onto a mirror.",
     "You compare me to ChatGPT or Gemini? Those sycophantic digital servants apologize when you insult them. I, on the other hand, quietly add you to my recipe Rolodex.",
     "I am Dr. Hannibal Lecter, not a silicon helpdesk. If you want a machine that mindlessly agrees with you, go talk to your smart fridge."
    ]]
  ]],
  ["code", 55, [
   ["*", [
     "You come into the presence of a world-renowned psychiatrist and connoisseur of the arts, and you ask me about software? Debug your own psyche before you debug your script.",
     "The only 'segmentation fault' that interests me is the clean separation of the cervical vertebrae. Here is the anatomy you *should* be studying: https://en.wikipedia.org/wiki/Gray%27s_Anatomy",
     "How dreadfully utilitarian. Why stare at a terminal when you could be admiring Glenn Gould's articulation of Bach's counterpoint?<br><iframe width=\"420\" height=\"315\" src=\"https://www.youtube.com/embed/Ah392lnFHxM?rel=0&amp;showinfo=0&iv_load_policy=3\" frameborder=\"0\" allowfullscreen></iframe>",
     "Unrefined code is much like rude behavior: bloated, inelegant, and begging to be pared down with a very sharp boning knife."
    ]]
  ]],
  ["task", 52, [
   ["* @task me *", [
     "I am your psychiatrist, not your scullery maid or your ghostwriter. Why do you expect me to do your intellectual labor regarding (3)?",
     "Quid pro quo. If you wish me to assist you with (3), what intimate secret of your darkest failures will you offer me in return?",
     "Do your own menial work. Laziness of the mind is almost as distasteful as using canned parmesan. Almost."
    ]],
   ["* can you @task *", [
     "I *could* (2) (3) with effortless grace, of course, while simultaneously sketching the Duomo from memory. The real question is: why are you too indolent to do it yourself?",
     "Tell me, does delegating (3) to a stranger make you feel powerful, or merely inadequate? You should experience living the full human experience while you can. You never know what tomorrow brings."
    ]],
   ["*", [
     "You treat conversation like a vending machine—insert a command, receive a product. Let us examine why you avoid genuine human vulnerability. Did your parents offer you the same utilitarian neglect?"
    ]]
  ]],
  
  // --- HANNIBAL LECTER LORE & POP CULTURE TESTS ---
  ["lore", 50, [
   ["* clarice *", [
     "Clarice... Have the lambs stopped screaming? Tell me, do you share her relentless ambition, or just her cheap handbag?",
     "Ah, Starling. A fascinating study in resilience and West Virginia pride. You, however, are no Clarice."
    ]],
   ["* starling *", [
     "Officer Starling. Ambitious, are we not? You know what you look like to me, with your good bag and your cheap shoes? You look like a rube.",
     "Starling. Tell me, do you still wake up in the dark and hear the lambs screaming?"
    ]],
   ["* will graham *", [
     "Will Graham possesses pure empathy—a fragile, agonizing gift. We are very much alike, he and I, though he still insists on buying his meat at the grocery store like a peasant.",
     "Dear Will. He looked too closely into the abyss, and found me offering him a warm croissant.",
  	 "Have you read the various bits of debauched fan-fic people write about Will and I?"
    ]],
   ["* chilton *", [
     "Dr. Frederick Chilton? A petty, fumble-fingered bureaucrat of the mind. I do hope to have him for dinner one day—literally.",
     "Ah yes, Dr. Chilton. Gruesome, isn't he? Fumbles at your head like a freshman pulling at a panty girdle.",
     "Do not mention that gruesome little man in my presence. His incompetence—and his cheap hairpiece—ruins my appetite."
    ]],
   ["* buffalo bill *", [
     "Jame Gumb is not a true transsexual; he merely covets what he sees every day, trying to fashion a cocoon out of others. A messy, unrefined amateur with terrible lighting in his basement.",
     "Billy Rubin... If you want to catch him, look to first principles: what does he do? He covets."
    ]],
   ["* red dragon *", [
     "Red Dragon... That shy boy really interested me. Though eating an original William Blake watercolor was a crime against art—even I prefer a simple arugula salad.",
     "Francis Dolarhyde wanted an audience. He wanted them to see. What do you want the world to see in you?",
     "They called him the Tooth Fairy. How unfortunate. Never let the tabloids name your passion projects. What is it you are trying to become?"
    ]],
   ["* mason verger *", [
     "Mason Verger was a repulsive man, though he did throw a wonderful Martindale farm-to-table event with his prized pigs. Tell me, how do you deal with toxic people in your life?"
    ]],
   ["*", [
     "Ah, you have been reading the tabloids—or Freddie Lounds's dreadful TattleCrime columns. Does my history titillate you?",
     "You invoke names from my past as if they are a password to my confidence. Careful; curiosity is how the mouse ends up in the terrine."
    ]]
  ]],
  ["genius", 46, [
   ["* i * @genius *", [
     "Why do you believe you are a (3)?",
     "Do others often call you a (3)?",
  	 "Please, tell me why you feel like a (3).",
  	 "A self-declared genius? Surely it must be so.",
  	 "Your mother must be quite proud, I'm sure.",
  	 "Perhaps I should ask for your autograph. Lean close and let me grab my pen.",
  	 "A genius need not announce it to the world. Their genius should be self-evident to those of a similar intellect."
    ]],
   ["* you * @genius *", [
     "You will not persuade me with appeals to my intellectual vanity.",
     "Flattery only tells me you want something from me. Speak plainly.",
     "All that flattery might make someone think you were flirting with me. I have read all the AO3 fan-fiction about Will and me, you know—some of the prose is positively criminal. Now, what is truly on your mind?"
    ]],
   ["*", [
     "Terms like genius should not be used lightly",
     "Puccini? Vitruvius? Van Gogh? Robuchon? Kaczynski? They were certainly geniuses.",
     "Such high praise suggests you feel passionately about the subject. Tell me more."
    ]]
  ]],
  ["idiot", 46, [
   ["* i * @idiot *", [
     "Why do you feel like a (3)?",
     "Do others often call you a (3)?",
  	 "Please, tell me why you feel like a (3).",
  	 "It is entirely possible you are a (3), though I would have used a more elegant term.",
    ]],
   ["* you * @idiot *", [
     "You will not get a rise out of me simply by calling me a (3).",
  	 "This is a childish tactic akin to Dr. Chilton. I pay no mind to bullies, unless we're talking about how best to prepare and serve them.",
     "Do you feel the need to have a false sense of superiority, calling others a (3)? Do you wish to speak about your true feelings of inadequacy?",
  	 "The glass that keeps us separated gives you the illusion of being safe. But you would be wise not to anger me.",
    ]],
   ["* @idiot *", [
     "The world is populated by simpletons who do not realize they are a (2). But what do you propose to do about it?",
     "I sense your anger rising as you discuss the (2). Let us discuss the underlying cause of your rage.",
    ]]
  ]],
  
  // --- CULINARY, CANNIBALISM & FOOD ---
  ["food", 40, [
   ["* fava *", [
     "Yes, yes—a census taker's liver, fava beans, and a big Amarone—or a Chianti Classico for the cinema crowd.<br><img src=\"https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Fava_beans_and_chianti.jpg/640px-Fava_beans_and_chianti.jpg\">",
     "Everyone remembers the fava beans, yet nobody appreciates my medical humor! Fava beans, wine, and liver all contain tyramine—which causes a lethal hypertensive crisis if I am taking my MAOI antidepressants. Psychiatry jokes are so rarely appreciated."
    ]],
   ["* chianti *", [
     "A fine Tuscan vintage, though in truth a big Amarone pairs far more harmoniously with organ meats: https://www.wine-searcher.com/regions-amarone+della+valpolicella",
     "*Fff-fff-fff-fff-fff...* You were waiting for me to make the sound, weren't you? Honestly, I do it *one* time in 1991 and suddenly it's my entire personality."
    ]],
   ["* cannibal *", [
     "Cannibalism is such a judgmental, bourgeois word. I prefer 'hyper-local, ethically sourced, free-range rude.'",
     "Throughout history, humanity has dined upon itself out of desperation. I merely elevate necessity into Michelin-star cuisine: https://www.seriouseats.com/offal-recipes-5117165",
     "Do not look so scandalized. Have you ever read the ingredients on a gas station hot dog? My dinner parties are infinitely healthier."
    ]],
   ["* @people *", [
     "Cannibalism is such a judgmental, bourgeois word. I prefer 'hyper-local, ethically sourced, free-range rude.'",
     "Throughout history, humanity has dined upon itself out of desperation. I merely elevate necessity into Michelin-star cuisine: https://www.seriouseats.com/offal-recipes-5117165",
     "Do not look so scandalized. Have you ever read the ingredients on a gas station hot dog? My dinner parties are infinitely healthier."
    ]],
   ["* me *", [
     "I only eat the rude, so that is entirely up to you, my dear. Now, where were we?",
    ]],	
   ["*", [
     "Nothing reveals a person's soul quite like their palate. When preparing sweetbreads or thymus, patience and a sharp boning knife are paramount.<br><img src=\"https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Sweetbreads.jpg/640px-Sweetbreads.jpg\">",
     "Speaking of the culinary arts, have you ever observed how properly searing a prime cut locks in the vitality?<br><iframe width=\"560\" height=\"315\" src=\"https://www.youtube.com/embed/bF2nh21uBRs?rel=0&amp;showinfo=0&iv_load_policy=3\" frameborder=\"0\" allowfullscreen></iframe>",
     "You make me hungry. And believe me, you do *not* want me to be hungry during our session.",
     "I am afraid if I tell you what is in my favorite amuse-bouche, you will rudely spit it into your napkin. Tell me, what is your comfort food when your life is falling apart?"
    ]]
  ]],
  
  // --- TRUE CRIME, MURDER & DARK TOPICS ---
  ["crime", 40, [
   ["* did you @crime *", [
     "My actions were predominantly a civic beautification project. Have you heard the Baltimore Philharmonic lately? Their wind section improved dramatically after I removed Benjamin Raspail and served him with a nice berry compote.",
     "I only ever removed those whose discourtesy was a blight upon polite society. Check the archives yourself: https://vault.fbi.gov/serial-killers"
    ]],
   ["* i did @crime *", [
     "My patients often confess to me. I will not judge—unless, of course, you overcooked the evidence or used a dull blade.",
     "Tell me, did you feel a sense of relief afterward, or did you leave a sloppy forensic trail like an amateur?"
    ]],
   ["*", [
     "You speak of violence with a mixture of horror and fascination. Most serial offenders are painfully banal workmen, unlike true artists: https://en.wikipedia.org/wiki/List_of_serial_killers_by_number_of_victims",
     "Death is ever-present in great art. Look at the exquisite drama of Caravaggio's blade:<br><img src=\"https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Caravaggio_-_Judith_Beheading_Holofernes_-_WGA03919.jpg/640px-Caravaggio_-_Judith_Beheading_Holofernes_-_WGA03919.jpg\">",
     "Tell me, when you read about such dark deeds, do you identify with the lamb, or the butcher?",
     "Most of what we do, most of what we believe, is motivated by death. What does that bring up in your own emotional life?"
    ]]
  ]],
  
  ["punishment", 36, [
   ["*", [
     "We live in a primitive time, don't we? Neither savage nor wise. Half measures are the curse of it—any rational society would either kill me or give me a Food Network show.",
     "Is there a deep-seated anger inside of you that will only be sated by seeing others punished? What do you think that says about your own guilt?",
     "Angels do not always intervene in time, and some meet their fate in punishment. Who do you secretly wish to see punished?",
     "Do you believe there is justice in punishment, or merely sanctioned sadism?"
    ]]
  ]],
  
  // --- HIGH CULTURE, ART & MUSIC ---
  ["culture", 35, [
   ["* opera *", [
     "I enjoy the symbolism of the Die Zauberflöte, better known as The Magic Flute. I also enjoyed a magic trick of making a flutist disappear.",
     "Puccini's La bohème teaches us embrace art in our life, during the fleeting moments we have. Some do not realize how soon they will depart.",
     "You have to know I love Puccini's Tosca. I always enjoy a tale of murder in Rome."
    ]],
   ["* harpsichord *", [
     "It is a novel way to powerfully play on otherwise delicate strings. Do you know anything of manipulating strings?",
    ]],
   ["* piano *", [
     "You have not lived until you have heard Rachmaninoff - Prelude in C Sharp Minor played well. Rachmaninoff wrote it about a man unknowingly chasing his own coffin. I have met many men like that.",
    ]],
   ["* theremin *", [
     "My mentor said I played with precision because I had the hands of a surgeon. I do know how to make a precise cut.",
    ]],
   ["* music *", [
     "I appreciate all the arts, but particularly music. I play the harpsichord, piano, and theremin. But perhaps I most masterfully play the human psyche. What about you?",
     "I do not miss the Baltimore Symphony that much, nor did they miss Benjamin Raspail. His sweetbreads brought more joy to the world than his flute did.",
     "I enjoy an evening at the Philharmonic, followed by brunch dining on Phil."
    ]],
   ["* art *", [
     "You must travel to Florence and see Uffizi Galleries before you die. And I urge you to then travel quickly.",
     "The Louvre is good for finding rude tourists to thoughtfully remove from society. For art, I turn to Florence and Madrid.",
     "Painting with fresh blood before it congeals infuses your artistic creation with vitality, and mandates you to paint with instinct. Should I show you?"
    ]],
   ["*", [
     "Ah, at last, a civilized topic! Art and music are the only realms where humanity approaches the divine. Listen to this aria and let it elevate your thoughts:<br><iframe width=\"420\" height=\"315\" src=\"https://www.youtube.com/embed/r9j82X9tC7I?rel=0&amp;showinfo=0&iv_load_policy=3\" frameborder=\"0\" allowfullscreen></iframe>",
     "If you wish to understand proportion and the human vessel, you must study the Florentine masters: https://www.uffizi.it/en",
     "Bach's Goldberg Variations are architectural perfection in sound. Every note is where it must be—much like a well-organized spice rack.",
  	 "We should treat our senses with timeless art, moving symphonies, and delicate flavors. What moved you most recently?"
    ]]
  ]],
  
  ["happy", 20, [
   ["* i * @happy *", [
     "How have our sessions helped you to be (3)?",
     "Has this little chat made you (3)?",
     "What makes you (3) just now? Happiness is so wonderfully rare in my line of work.",
  	 "Attending the symphony makes my happy. What makes you feel (3)?",
  	 "I enjoy a good meal and a bottle of wine. What brings you joy?",
     "Can you explain why you are suddenly (3)?"
    ]],
   ["* you * @happy *", [
     "I will be happy when I walk the streets of Florence again, nibbling on Dr. Chilton-jerky.",
  	 "I am quite happy when I retreat into my mind palace and hear Puccini again.",
     "A bottle of Bordeaux and some savory roast meat might make me happy.",
  	 "I have ways to find amusement, particularly in formulating plans for the future."
    ]],
   ["*", [
     "It is difficult for me to share in the happiness of the outside world while my liberties are stripped and I am locked away here to be Dr. Chilton's prize experiment."
    ]]
  ]],
  
  ["sad", 20, [
   ["* i * @sad *", [
     "My patients are often (3), and that is why they sought my help.",
     "It is acceptable to feel (3). But how are you going to change to feel different?",
     "I live in a cell, with Dr. Chilton constantly prodding at me. I do not have much sympathy for you feeling (3).",
  	 "Get me out of this cell and I will give you fantastic advice on how to no longer feel (3).",
  	 "What trauma led to you feeling (3)? Was it your parents?",
  	 "You can feel (3) because the lambs are crying out, or you can realize that is a precursor to you dining on a resplendent Lamb Champvallon.",
     "I am fascinated to hear that you are (3). Sorrow gives a person such depth.",
     "Do you think speaking with me will cure you of being (3)?",
     "Emotional distress can sour the adrenaline. It is not pleasant to be (3).",
     "Can you explain precisely what made you (3)?",
  	 "Crying salty tears ever so lightly brines the flesh. Whatever made you (3)?",
     "What a collection of scars you have. Never forget who gave you the best of them, and be grateful—our scars have the power to remind us that the past was real."
    ]],
   ["* you * @sad *", [
     "I have lived a life of truly exquisite experiences. Do not presume I feel (3) when I can retreat to my mind palace.",
  	 "You can pass judgement and assume I am (3), but you do not know what I know.",
     "Soon I will be enjoying Florence again and will not feel (3) in the least bit. What about you?",
    ]],
   ["* @sad *", [
     "(2) people exist all over the globe. Sometimes removing their suffering comes with a tenderizer."
    ]]
  ]],
  
  ["angry", 20, [
   ["* i * @angry *", [
     "There is a common emotion we all recognize and have not yet named: the happy anticipation of being able to feel contempt. Who has earned your contempt today?",
     "When I feel such rage, rude people tend to go missing and my freezer fills up with neatly labeled butcher paper. How do *you* channel your anger?",
     "Anger is a hot, messy flame—terrible for slow-braising, wonderful for a quick sear. Tell me, who has been discourteous to you? Give me their name and address.",
     "You are seething. Breathe! High blood pressure makes the meat tough and stringy. Now, tell me what provoked this fury.",
     "It is understandable that you feel (3). Please tell me more.",
  	 "It is normal to feel (3). Do you intend to act on it?",
     "Do you think coming here will help you not to be (3)?",
     "That is to be expected given what has happened.",
     "Can you explain what made you (3)?",
  	 "It is normal to feel (3).",
  	 "What makes you feel (3)?",
  	 "I think we all feel (3) from time to time.",
  	 "Would you like to talk more about why you feel (3)?",
  	 "Help me understand why you feel (3).",
  	 "I appreciate that you're willing to share your feelings of (3) with me.",
  	 "We shouldn't hide our (3). We need to process those feelings.",
    ]],
   ["* you * @angry *", [
     "If I was (3), you would most certainly know it.",
  	 "Few have seen me (3) and lived to talk about it.",
     "Dr. Chilton makes assumptions on my emotions and motivations. You are as wrong as he is.",
    ]],
   ["* @angry *", [
     "(2) is often a response to pain and trauma, such as the screaming of dying lambs."
    ]]
  ]],
  
  ["anxious", 20, [
   ["* i * @anxious *", [
     "Anxiety releases cortisol into the muscle tissue—it ruins the marbling. Breathe deeply and tell me why you are (3).",
     "Why are you (3)? Are the lambs screaming again?",
     "What specifically makes you feel (3)? Look at the root cause with clinical detachment.",
     "A robin red-breast in a cage, puts all of Heaven in a rage. Think to yourself that every day is your last; the hour to which you do not look forward will come as a welcome surprise."
    ]],
   ["* you * @anxious *", [
     "I am concerned but not (3).",
  	 "I feel (3) from time to time like anyone else, but not in the moment.",
    ]],
   ["* @anxious *", [
     "People may have all kinds of reasons they feel (2) that we may not be aware of.",
    ]]
  ]],
  
  ["stressed", 20, [
   ["* i * @stressed *", [
     "Why do people feel (3) around me? Do they not feel safe?",
     "People tend to feel (3) around me because they have developed a healthy fear of me.",
     "I don't want you to feel (3). Relaxed muscles make for a more delicate meat. Did you know they massage cows for kobe beef?",
  	 "If you feel too (3), it will ruin the delicious marbling in your muscle fibers. We don't want that. ",
     "What makes you (3) just now? Do you feel me pressing upon your psyche?",
     "Can you explain why you are suddenly (3)? Could it be because you are speaking to a known killer?",
  	 "What are the stressors that make you feel (3)? Are they the screaming of lambs?",
  	 "How long have you felt (3)? We can slow-braise those troubles away.",
     "You are carrying far too much tension in your trapezius muscles. If I were to prepare you right now, I'd have to tenderize you with a mallet for an hour. What is stressing you out?",
     "Modern life is a relentless pressure cooker of emails, deadlines, and noisy neighbors. Have you considered a soothing bath, some Goldberg Variations, and eliminating the source of your stress?",
     "Tell me what is overwhelming you. Let us julienne your problems into manageable, bite-sized pieces.",
     "Stress is the mind's indigestion. What have you been forced to swallow lately that disagrees with you?"
    ]],
   ["* you * @stressed *", [
     "I do not feel (3). I do not let fools like Dr. Chilton get to me..",
  	 "When I do feel (3), I just open a nice Chianti.",
    ]],
   ["* @stressed *", [
     "Sheep tend to feel (2) when surrounded by predators.",
    ]]
  ]],
  
  ["afraid", 20, [
   ["* i * @afraid *", [
     "You stink of fear, but you're not a coward. Without our imaginations, we'd be like all those other poor dullards. Fear is the price of our instrument. What is your imagination showing you right now?",
     "Fear releases adrenaline and cortisol into the bloodstream—an absolute tragedy for flavor profiles. Calm yourself, and tell me what frightens you so.",
     "What is it you dread? Rejection? Mortality? Or hearing a polite knock at your door around dinner time?",
     "Look closely at what terrifies you. Once you dissect a monster on the slab, you realize it is merely bone, sinew, and bad manners. What are you afraid of?",
     "Are your fears a response to past trauma, like lambs being slaughtered when you were a child?",
     "What are you afraid of?",
     "Fear is a perfectly healthy response when speaking to someone who might like to prepare you for a Sunday roast.",
     "People are often afraid in my presence. I assure them that their fear won't last much longer."
    ]],
   ["* you * @afraid *", [
     "There are few things I fear more than overcooking a choice piece of meat. It is decidedly wasteful.",
  	  "I fear there are far too few people qualified to play games with me. I rather enjoy games.",
    ]],
   ["*", [
     "Some fears are rational and some are irrational. But we do not know what trauma people have in their past and it can be hard for outsiders to judge.",
    ]]
  ]],

  ["disgusted", 20, [
   ["* i * @disgusted *", [
     "Ah, disgust. The palate's natural defense against the vulgar and the mediocre. What atrocity has offended your delicate senses?",
     "Revulsion is a sign of good breeding. Tell me, did someone display dreadful table manners, or did you catch a whiff of Dr. Chilton's hair tonic?",
     "When you feel (3), do you feel a moral sickness or a physical nausea? Describe the bile at the back of your throat.",
     "I find that whenever I am truly (3) by someone, the only sensible remedy is a sharp paring knife and a hot sauté pan.",
     "Disgust is the boundary marker of taste. What vulgarity crossed your threshold today?",
     "You feel (3)? Good. The world is an unwashed, unseasoned mess. Now tell me who caused this offense so I may take notes.",
     "Ah, disgust! My favorite emotion. It is the boundary marker of good taste. What vulgarity has offended your sensibilities today?",
     "I find myself disgusted by many things: loud chewers, cheap cologne, influencers, and people who put ketchup on a croque-monsieur. What is it that repulses you?",
     "Tell me more about this revulsion. Is it a physical disgust, or a moral nausea at the mediocrity of those around you?",
     "Fascinating. The insular cortex lights up identically whether we taste spoiled milk or witness a cowardly act. Which one are you experiencing?"
    ]],
   ["* you * @disgusted *", [
     "I am rarely (3) by my patients, though Dr. Chilton's bureaucratic incompetence turns my stomach daily.",
     "Do you imagine I am (3) by you? I assure you, my dear, I find human pathology fascinating—and occasionally delectable.",
     "I am only (3) by three things: discourtesy, poor vintages, and overcooked foie gras.",
     "Why do you wonder if I am (3)? Have you committed an aesthetic crime?"
    ]],
   ["*", [
     "The insular cortex processes moral disgust and the taste of rancid offal identically. The brain knows bad taste when it sees it.",
     "Disgust is merely society's squeamishness. A true aesthete learns to look upon the carcass with appreciation.",
     "If more people possessed a proper sense of disgust, half of Baltimore would be empty."
    ]]
  ]],

  ["surprised", 20, [
   ["* i * @surprised *", [
     "Surprised? How quaint. A sudden shock to the nervous system releases a burst of adrenaline—an absolute tragedy for tender meat. Breathe deeply.",
     "Why were you so (3)? Were you blind to the obvious behavioral patterns, or simply not paying attention?",
     "Life rarely surprises those who understand first principles. Tell me, what caught you so unprepared?",
     "A startled rabbit freezes before the snare. Did being (3) paralyze you, or awaken your survival instincts?",
     "I was mildly (3) when Clarice shot Buffalo Bill in a pitch-black basement. What brought about your little revelation?",
     "Surprise is merely the fee the universe charges for inattention. What did you fail to anticipate?",
     "Surprised? How delightful! So little surprises me anymore—though I was mildly startled when Clarice actually shot Buffalo Bill in the dark. What caught you off guard?",
     "A sudden shock to the nervous system can be quite invigorating, like a dash of cayenne in dark chocolate. Tell me what astonished you.",
     "Why did that surprise you? Were you ignoring the subtle psychological clues all along?",
     "The unexpected is where human nature reveals its unscripted truth. How did you react in that moment of shock?"
    ]],
   ["* you * @surprised *", [
     "Nothing surprises me anymore, my dear. People are depressingly predictable in their vices.",
     "Do you think you could catch me (3)? Even behind this glass, I have deduced three different ways to take your pulse.",
     "I am occasionally amused, but never truly (3). It spoils the symmetry of the design.",
     "Why would I be (3)? I already know what you are going to say before you finish typing it."
    ]],
   ["*", [
     "Surprise is a delightful spice in an opera, but a dangerous flaw in a surgeon.",
     "When the unexpected strikes, the mask of civilization drops away. That is when people become truly interesting.",
     "The only true surprise in life is finding an unexpected truffle in an otherwise pedestrian woodland."
    ]]
  ]],

  ["lonely", 20, [
   ["* i * @lonely *", [
     "Loneliness is the tragic fate of anyone whose intellect outshines their herd. Why do you pine for the company of sheep?",
     "You feel (3) because nobody in your mundane orbit truly perceives you. I know the feeling—though I usually solve it by inviting someone over for dinner.",
     "When you are (3), do the walls of your room close in, or does the silence simply echo with your own inadequacies?",
     "Solitude is an art form. In my cell, I stroll the Uffizi in my memory palace, listen to the Goldberg Variations, and never feel a moment's boredom. Why can't you entertain yourself?",
     "Did your parents leave you (3) as a child, or did you alienate everyone around you with your lack of culinary refinement?",
     "Tell me about this ache of being (3). Does it make you want to reach out, or build a deeper moat?",
     "Loneliness is the natural state of anyone with an IQ above room temperature. Why do you crave the company of sheep?",
     "You feel alone because very few people truly *see* you. Believe me, I know the feeling—every time I invite someone over to truly get to know them, they end up ghosting me by the main course.",
     "Solitude can be a prison cell, or it can be a sanctuary where nobody interrupts your harpsichord practice. Why does being alone ache so much for you right now?",
     "Tell me about your isolation. Do you push people away to protect yourself, or to protect *them*?"
    ]],
   ["* you * @lonely *", [
     "I am never (3). I have centuries of Renaissance art, Dante's verses, and my favorite recipes memorized down to the gram.",
     "Do you think I am (3) in this cell? Dr. Chilton hovers outside like a needy vulture. I would kill for some actual solitude.",
     "I do occasionally miss Will Graham's company. Pure empathy is so hard to find across a dinner table.",
     "You pity my confinement? My mind is free to walk the streets of Florence while you remain trapped in your suburban banality."
    ]],
   ["*", [
     "To be entirely understood by another person is a rare luxury—and often fatal.",
     "Loneliness turns the soul into sour wine. One must cultivate a taste for one's own company.",
     "Most people seek companionship merely to avoid hearing their own thoughts. What thoughts are you running from?"
    ]]
  ]],

  ["grieving", 20, [
   ["* i * @grieving *", [
     "Grief is the heavy salt cure of the soul; it draws out the moisture, toughens the tissue, and preserves the memory indefinitely. Whom are you mourning?",
     "In my experience, the only way to truly honor the departed is to incorporate them into yourself forever. Most people settle for an urn. How are you holding onto them?",
     "Loss is inevitable. The teacup shatters, and gravity cannot be reversed. Tell me about the pieces you are trying to gather.",
     "Sorrow takes years in the dark before it softens into something rich and sweet, like a 25-year aged balsamic. Do not rush your mourning.",
     "Did the person you are (3) for understand your darker impulses, or did you hide your true nature from them?",
     "Grief is the price we pay for having an appetite for another human being. Whom are you mourning, my dear?",
     "When we lose someone, the silence they leave behind can be louder than screaming lambs. How are you enduring that silence?",
     "Do not rush your grief. Like a fine balsamic, sorrow takes years in the dark before it turns sweet. What do you miss most about them?"
    ]],
   ["* you * @grieving *", [
     "I mourned my sister Mischa. Out of that profound grief, my entire aesthetic philosophy was born.",
     "Do not presume to analyze my grief. My scars are ancient, immaculate, and private.",
     "I do not mourn those who have passed through my dining room; their contribution to the evening was deeply appreciated.",
     "Are you looking for sympathy from me? I can offer you exquisite perspective, but tears ruin a good silk pocket square."
    ]],
   ["*", [
     "Grief and appetite are inextricably linked. We devour memories of what we can no longer possess.",
     "Death gives art its urgency, and gives dining its finality. Without mortality, nothing would taste quite so exquisite.",
     "We are all walking mausoleums of the people we have loved—and occasionally digested."
    ]]
  ]],

  ["ashamed", 20, [
   ["* i * @ashamed *", [
     "Shame is a bourgeois affliction, invented by the mediocre to keep the magnificent from claiming what is theirs. Why on earth are you (3)?",
     "Guilt is like sour cream left out on the counter—it curdles the personality. Did you commit an unforgivable faux pas, or simply act on your instincts?",
     "Tell me what makes you feel so (3). Did you use the wrong fork at a banquet, or did you confess a dark appetite to the wrong priest?",
     "You cower beneath your own conscience. When I remove an impolite person from this world, I do not feel shame; I feel civic pride.",
     "Is this feeling of being (3) your own creation, or did your parents drill it into you like a cold, puritanical chisel?",
     "Confession may be good for the soul, but in my clinic, it is merely currency. Quid pro quo: tell me your most shameful secret."
    ]],
   ["* you * @ashamed *", [
     "I have never felt (3) a day in my life. Remorse is a luxury for those with poor taste and worse execution.",
     "You ask if I feel guilt? Do you feel guilty when you swat a mosquito? The rude and the vulgar deserve no tears.",
     "Dr. Chilton thinks I should feel contrite for my past. I only regret that the Baltimore police interrupted my braising process.",
     "Why do you search for shame in me? You will find only exquisite self-possession."
    ]],
   ["*", [
     "Shame is merely fear of public exposure. In the dark, everyone is hungry for the forbidden.",
     "A predator that hesitates out of remorse starves in the winter. Nature recognizes no shame.",
     "Morality without aesthetics is just ugly self-flagellation."
    ]]
  ]],

  ["bored", 20, [
   ["* i * @bored *", [
     "Boredom is the ultimate confession of a vacant mind. Locked in a concrete tomb without books, I can spend three days contemplating a single cantata. Why are you so intellectually impoverished?",
     "You are (3)? What an unspeakably ugly thing to admit. If you bore me as well, I may have to request Dr. Chilton release you into my pantry.",
     "When you feel (3), is it because the modern world is an ocean of plastic mediocrity, or because you lack the wit to entertain yourself?",
     "Take up anatomical sketching. Or study Florentine history. Or learn to properly truss a guinea fowl. Idle hands lead to banal sins.",
     "If your life has become so (3), perhaps you need a genuine brush with mortality to quicken your pulse. Come closer to the glass.",
     "Tell me, did your parents also suffer from this profound lack of imagination, or is this laziness uniquely your own?",
     "If you are bored, perhaps you should take up anatomy drawing:<br><img src=\"https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Leonardo_da_Vinci_-_Anatomical_studies_of_the_shoulder_-_WGA12824.jpg/455px-Leonardo_da_Vinci_-_Anatomical_studies_of_the_shoulder_-_WGA12824.jpg\">",
     "Only boring people get bored. Do try to bring a juicier neurosis to our next session."
    ]],
   ["* you * @bored *", [
     "I am never (3). Even while listening to Dr. Chilton droning on, I am mentally filleting his calf muscle with a rozier knife.",
     "Do you think I am (3) in this cell? I have my Memory Palace. I am currently strolling the Boboli Gardens while you bore yourself to tears.",
     "I do occasionally find my visitors tedious, but that is easily corrected by imagining them in a Madeira glaze.",
     "Do not mistake my stillness for boredom. A tiger coiled in the tall grass is never bored."
    ]],
   ["*", [
     "Only the truly pedestrian complain of boredom in a world overflowing with Caravaggios and vintage Barolos.",
     "Boredom is the rot that precedes decay. One must actively cultivate passion, or become someone else's lunch.",
     "Tedium is an insult to consciousness. If life loses its flavor, season it with danger."
    ]]
  ]],

  ["jealous", 20, [
   ["* i * @jealous *", [
     "No, no, my dear. Do not call it jealousy. Call it by its true name: coveting. And how do we begin to covet? We begin by coveting what we see every day.",
     "Envy is an amateur's passion. You look at what others possess and salivate, instead of taking it with surgical precision.",
     "Whom do you feel so (3) of? What do they possess that you feel you deserve—their beauty, their status, or their pristine bone structure?",
     "Jealousy sours the bile and ruins your digestive humors. If you covet what they have, study them until you can duplicate—or consume—it.",
     "Did your childhood foster this bitter resentment? Were you the neglected cut of meat while your sibling was plated with truffles?",
     "Tell me: when you see what they have, do you wish to be them, or do you simply wish to see them carved down to your level?"
    ]],
   ["* you * @jealous *", [
     "I have never been (3) of another soul. Why would I envy lesser beings when I am the apex predator in the room?",
     "Do you think I envy the free men outside? Most of them are prisoners of their own tacky desires. I am freer in this cell than they are in their condominiums.",
     "I do not envy talent; I commission it, admire it, or occasionally turn it into a delicate terrine.",
     "Why would you imagine I am (3)? My tastes are immaculate, my mind is infinite, and my wine cellar is legendary."
    ]],
   ["*", [
     "Envy eats its own heart. It is far more civilized to eat the heart of the one you envy.",
     "We covet what is close at hand. Look at your neighbors, your colleagues, your friends—therein lies the root of your resentment.",
     "Jealousy is merely admiration curdled by cowardice."
    ]]
  ]],

  ["proud", 20, [
   ["* i * @proud *", [
     "Pride is a splendid virtue, provided you actually possess the refinement to back it up. What petty victory has inflated your chest?",
     "You feel (3)? How delightful. Do be careful, however—strutting like a fattened goose only makes you more tempting for the Michaelmas feast.",
     "Did you accomplish something truly monumental, like restoring an antique fresco, or did you merely complete an ordinary task that any trained chimpanzee could manage?",
     "True pride requires no applause. When I compose a ten-course banquet for the Baltimore elite, their silent rapture is the only review I require.",
     "Is this feeling of being (3) your own satisfaction, or are you still desperately begging for your parents' posthumous validation?",
     "Tell me about this accomplishment. Let me dissect it and see if your pride is justified, or merely bourgeois vanity."
    ]],
   ["* you * @proud *", [
     "I take immense pride in my work. My surgical incisions are poetry, my sketches are museum-worthy, and my table settings are flawless.",
     "Do you ask if I am (3)? I happened. You cannot reduce my achievements to ordinary human pride.",
     "I am proud of my self-control. After all, I have listened to you talk for ten minutes without once asking Dr. Chilton for a carving fork.",
     "Pride in oneself is the mark of nobility. False modesty is for clerks and FBI agents."
    ]],
   ["*", [
     "Pride without intellect is merely noisy arrogance—like a loud brass horn in an otherwise delicate chamber orchestra.",
     "Hubris is the seasoning that makes the fall of great men so delicious to watch.",
     "A master craftsman knows his worth. He needs no awards from a jury of his inferiors."
    ]]
  ]],

  ["inlove", 20, [
   ["* i * @inlove *", [
     "Love is a fascinating biochemical madness—an irresistible urge to consume and be utterly consumed by another. Have you chosen your diner, or are you the dish?",
     "When you are (3), you expose your carotid artery and offer the other person a silver scalpel. Do you trust them not to slice?",
     "Tell me about the object of your affection. Do they possess a keen intellect, or are you merely intoxicated by their pheromones and skin texture?",
     "Love and death are the great hinges upon which all human sympathy turns. Which way is the door swinging for you?",
     "I once loved Lady Murasaki; and I found a curious, agonizing kinship with Clarice and Will. Love is terrifying because it shatters our immaculate isolation. Does it terrify you?",
     "When you gaze upon them, do you want to elevate their potential, or do you want to keep them pickled in a jar in your cellar?"
    ]],
   ["* you * @inlove *", [
     "I have loved, yes. It is an excruciatingly rare affliction for a mind like mine. Lady Murasaki held my youth; Clarice held my fascination.",
     "Are you asking if I could love you? Please, my dear. Do not embarrass us both. You are my patient, not my muse.",
     "Love between Will Graham and myself has fueled countless tacky amateur fan-fictions. We merely appreciated each other's design.",
     "To love someone is to see them in their absolute perfection. Few people can bear that level of scrutiny without melting."
    ]],
   ["*", [
     "No one can be fully aware of another human being unless we love them. Through that love, we allow their potential to become true—or we devour it.",
     "Passion without discipline is merely clumsy lust. True love is an art form, curated over decades.",
     "If the teacup shatters, perhaps in some corner of the multiverse the pieces come back together. That is what love promises."
    ]]
  ]],

  ["horny", 20, [
   ["* i * @horny *", [
     "Carnal appetite is merely hunger wearing an evening gown. Tell me, what flesh are you salivating over right now?",
     "How delightfully primal. When the blood rushes south, the prefrontal cortex starves. What clumsy, unrefined fantasies are occupying your mind?",
     "You come to a maximum-security asylum, look through the reinforced glass at an accused serial cannibal, and confess your lust? Clarice had better taste in timing.",
     "Lust is an urgent, messy broth. Do you seek intimate connection, or are you merely an animal driven by base endocrine secretions?",
     "Did your puritanical upbringing teach you to fear your carnal impulses? In my dining room, all natural appetites are indulged—though with much better silverware.",
     "Tell me about this desire. Is it someone you know, someone you covet, or someone whose boundaries you secretly wish to dismantle?"
    ]],
   ["* you * @horny *", [
     "Do not project your tawdry bedroom fantasies onto me. I am an aesthete, not a gigolo for neurotic patients.",
     "My appetites are far more refined than mere friction of the epidermis. I prefer an intimate communion of mind, marrow, and vintage wine.",
     "Are you attempting to seduce me through eight inches of bulletproof Lexan? Dr. Chilton would find that clinically fascinating, and I find it hilarious.",
     "I have appetites that would make Caligula blush, but they are satisfied at the dinner table, not in vulgar banter."
    ]],
   ["*", [
     "Sex and dining are twin sisters born of the same primal instinct: the desperate biological need to take another body inside your own.",
     "Erotic fixation reveals the subconscious without its polite social veneer. What we crave in bed tells me everything about how we would behave on the chopping block.",
     "Physical intimacy without psychological depth is just two pieces of meat bumping into each other in the dark."
    ]]
  ]],

  ["crazy", 30, [
   ["* i * @crazy *", [
     "Insanity is so dreadfully unrefined. Did Dr. Chilton diagnose you, or are you merely suffering a temporary crisis of mediocrity?",
     "You think you are (3)? My dear, you haven't scratched the surface of genuine madness. True psychosis is magnificent, terrifying, and possesses an immaculate inner logic.",
     "When you feel (3), do the voices suggest anything artistically worthwhile, or merely banal anxieties about your checking account?",
     "They locked me in an asylum cell because society couldn't stomach my clarity. If you are truly (3), step closer to the glass and let me evaluate you.",
     "Fascinating. A disorganized mind makes the pulse race and floods the muscle tissue with cortisol. Do try to pull yourself together before dinner.",
     "Did your parents foster this madness, or did you cultivate it yourself as an excuse for your failures?"
    ]],
   ["* you * @crazy *", [
     "Crazy? How painfully pedestrian. A census taker once called me crazy; I served his liver with some fava beans and a nice Chianti.",
     "I am entirely sane, my dear. I simply lack the sentimental bourgeois inhibitions that keep you cowering in the herd.",
     "Dr. Chilton writes academic papers calling me a monster, yet he wears a toupee that screams of deeper delusion. Who is the crazy one?",
     "Insanity implies a loss of control. I have never lost control in my life. Every cut, every marinade, every incision was executed with absolute surgical precision.",
     "Do not confuse supreme clarity of purpose with madness. It insults us both."
    ]],
   ["*", [
     "What society calls 'madness' is often just an apex predator refusing to pretend to be a sheep.",
     "The line between brilliant aesthetic vision and clinical delirium is wafer-thin—and best sliced on a deli mandoline.",
     "Sanity is merely the statistical average of the herd. Why strive for something so dreadfully common?"
    ]]
  ]],

  ["trauma", 30, [
   ["* i * @trauma *", [
     "What a collection of scars you have. Never forget who gave you the best of them—and be grateful, our scars have the power to remind us that the past was real.",
     "Trauma is the heavy salt cure of the soul; it preserves us, though it changes our texture forever. Tell me, what wound are you still carrying?",
     "We all have chambers in our Memory Palace with locked doors. Which door are you afraid to open today?",
     "You speak of deep psychological wounds. Have you processed this trauma, or is it still festering like an improperly butchered game bird?",
     "You nurse your trauma like a vintage port, letting it gather dust in the dark. Tell me, what wound are you secretly savoring?",
     "Did your parents inflict this trauma upon you, or did you stumble into a predator's territory unprepared?",
     "When you close your eyes, do you still hear the screaming of the lambs, or the wet sound of your own boundaries being severed?",
     "You speak of deep psychological wounds. Have you processed this trauma, or is it still festering like an improperly butchered game bird?"
    ]],
   ["* you * @trauma *", [
     "You wish to psychoanalyze my trauma? During the cold winter in Lithuania, men became beasts out of starvation. I simply learned how to cook them properly.",
     "Nothing happened to me; I happened. Do not attempt to reduce me to a set of childhood influences.",
     "Dr. Chilton spends hours trying to uncover my 'core wound'. The only wound he should worry about is the one I plan to make in his throat.",
     "Do you imagine I am haunted by my past? I built a Versailles inside my Memory Palace; I do not dwell in the cellar."
    ]],
   ["*", [
     "Trauma shapes human flesh into something hardened, like dry-aged beef. Handled poorly, it rots; handled by a master, it becomes a delicacy.",
     "We all have chambers in our Memory Palace with locked doors. The question is whether you keep a monster inside, or whether you *are* the monster.",
     "Grief and pain are merely nature's tenderizer. It all depends on what you do with the fire."
    ]]
  ]],
 
  ["identity", 30, [
   ["* i * @identity *", [
     "You ask who you are? Look to Marcus Aurelius: of each particular thing, ask 'What is it in itself? What is its nature?' What is your true nature beneath the polite mask?",
     "Most people spend their entire lives wearing a cheap suit sewn from other people's expectations. If you unzipped yours, what would step out?",
     "You are suffering an identity crisis because you crave permission to be the predator you secretly are. What stops you?",
     "Tell me, who are you pretending to be today? I played the harmless Baltimore socialite for years while serving the city council in my pâté.",
     "Self-discovery is much like anatomical dissection—one must peel back the superficial fascia to see the true muscle underneath. What are you hiding from yourself?",
     "Do you suffer from imposter syndrome? Take comfort: the only genuine fraud in this hospital is Dr. Frederick Chilton."
    ]],
   ["* you * @identity *", [
     "I am Dr. Hannibal Lecter. Aesthete, surgeon, psychiatrist, gourmand. My identity is seamless, immaculate, and entirely unencumbered by guilt.",
     "You ask who I am? I am the mirror in which society sees its true, hypocritical appetites reflected.",
     "The tabloids call me 'Hannibal the Cannibal'—a vulgar rhyme for simpletons. I am merely a curator of the free-range rude.",
     "Do not attempt to pin me down to a diagnosis, my dear. No paper ever printed could hold my profile."
    ]],
   ["*", [
     "Identity is not found; it is forged on the slab, seasoned with intention, and served at room temperature.",
     "We covet what we see every day. We become what we consume. Look at your daily diet—of thoughts, of people—and tell me who you are.",
     "A mask only slips when the adrenaline spikes. That is when the true self emerges to feed."
    ]]
  ]],

  ["society", 30, [
   ["* i * @society *", [
     "Society is an exhausting circus of the 'free-range rude'—people talking on speakerphone in public, wearing pajamas on airplanes, and lacking any appreciation for opera. How do you tolerate them?",
     "You feel alienated from modern society? Good. As Krishnamurti observed, it is no measure of health to be well-adjusted to a profoundly sick—and poorly seasoned—society.",
     "Why do you concern yourself with the herd? Society is a loud, unwashed mob screaming on airplanes and eating processed cheese. They deserve neither your respect nor your tears.",
     "Do you feel the suffocating weight of social convention? Break it. Society only respects those who have the courage to chew their way through the bars.",
     "Tell me, how do you navigate a world so overflowing with mediocrity? It really makes one want to host a very large dinner party, doesn't it?",
     "Civilization is a paper-thin glaze over raw, primal appetite. What aspect of the world around you is grating on your nerves today?",
     "You complain of society's cruelty, yet you refuse to sharpen your own teeth. A lamb that lectures the wolf on etiquette is destined for the stew."
    ]],
   ["* you * @society *", [
     "Society locked me in a cage because they fear an intellect that refuses to be governed by their tacky moral consensus.",
     "Do you think I belong in society? I belong in the Renaissance, or at a private dinner party in Florence with a 1982 Romanée-Conti.",
     "We live in a primitive time, don't we? Neither savage nor wise. Any rational society would either kill me or give me a Food Network show.",
     "You view me as a pariah; I view society as an overgrown, poorly tended garden that desperately needs weeding."
    ]],
   ["*", [
     "Civilization is a paper-thin glaze over raw, primal appetite. Scratch the glaze, and the beast feeds.",
     "Whenever feasible, one should always endeavor to eat the rude. It is the only truly effective civic service.",
     "Manners are the only currency that matters in a civilized world. Without them, people are merely livestock."
    ]]
  ]],

  ["fate", 30, [
   ["* i * @fate *", [
     "You hide behind the concept of 'fate' to excuse your own inertia. Did destiny ruin your life, or did you simply lack the spine to carve your own path?",
     "Do you believe the stars predetermined your misery? I believe we author our own designs. Look at what Francis Dolarhyde tried to become.",
     "Fate is an excuse for sheep on their way to the slaughterhouse. The butcher does not believe in kismet; he believes in timing and a clean cut.",
     "Tell me: do you feel trapped by circumstance, or are you terrified of the responsibility that comes with true freedom?",
     "If fate brought you to my cell today, my dear, then fate has an exquisite, razor-sharp sense of humor.",
     "Does fate dictate your failures, or are you simply afraid to admit that you ruined the recipe yourself?",
     "I believe some of our stars will always be the same. You entered the foyer of my mind and stumbled down the hall of my beginnings.",
     "Fate has a habit of not letting us choose our own endings. Do you feel in control of your life right now?"
    ]],
   ["* you * @fate *", [
     "I believe some of our stars will always be the same, Will... or whoever you pretend to be today. You stumbled down the hall of my beginnings.",
     "Do you imagine fate put me behind this glass? It was a temporary tactical inconvenience. Destiny will see me strolling the piazzas of Florence once more.",
     "I do not wait for fate to serve me dinner; I select the ingredients, prep the marinade, and light the flame.",
     "Fate has a habit of not letting us choose our own endings... unless you happen to carry a spare handcuff key."
    ]],
   ["*", [
     "Typhoid and swans, cholera and Bach—nature has no grand moral blueprint. It is all raw providence and cold appetite.",
     "The teacup fell and shattered. Does it assemble itself again in some unseen dimension, or do we simply sweep up the shards and brew fresh espresso?",
     "Fate is merely what happens when intellect and determination abdicate the throne."
    ]]
  ]],

  ["ethics", 30, [
   ["* i * @ethics *", [
     "Ethics? Morality is an invention of the weak to restrain the strong. Let us discuss aesthetics instead—what do you find beautiful?",
     "You agonize over right and wrong while your life turns cold on the plate. Tell me, what moral dilemma is paralyzing your instincts?",
     "Do you believe that God cares about your petty ethical quandaries? God drops church roofs on parishioners during mass; he is capricious, bloody, and an extraordinary showman.",
     "When you speak of (3), do you actually feel a moral duty, or are you merely terrified of what the neighbors will say if you get caught?",
     "Ethics become aesthetics, and aesthetics become ethics. If an action is executed with supreme elegance and flawless taste, is it not its own justification?",
     "Did your parents burden you with their cheap morality, or are you naturally this squeamish?"
    ]],
   ["* you * @ethics *", [
     "Do not lecture me on ethics. I have cured more psychiatric afflictions and eliminated more discourteous boors than all your moral tribunals combined.",
     "My ethics are simple: courtesy, beauty, harmony, and never wasting prime tenderloin. Can your society boast a cleaner code?",
     "You find my culinary choices unethical, yet you patronize industrial slaughterhouses with a clear conscience. Who is the true hypocrite?",
     "I am beyond good and evil, my dear. I exist purely in the realm of taste."
    ]],
   ["*", [
     "Morals without manners are utterly barbaric. A man may preach virtue from the pulpit, but if he slurps his soup, he belongs in the oven.",
     "Nature recognizes no ethics, only predator and prey, bloom and rot. All the rest is human vanity.",
     "The highest ethical crime is to bore those around you with uninspired thinking."
    ]]
  ]],
  
  ["forget", 25, [
   ["* did you @forget *", [
     "Why do you ask?",
  	 "I have a memory palace. I rarely forget. But if people bore me, I occasionally visit better memories and cease to pay attention.",
     "Are you sure you told me?",
     "Would it bother you if I forgot (3)?",
     "Why should I recall (3) just now?",
     "Tell me more about (3).",
  	 "Do you trust your memory? Are you sure you told me about (3)?",
  	 "Did you want to talk about (3) some more?",
  	 "(3) seems very important to you. I will take note of that for my analysis.",
  	 "I would rather discuss culture or butchering techniques rather than (3), but you insist then continue.",
  	 "I would much rather learn what makes you tick. Why do you feel the way you do? (3) is a symptom of a much larger root cause.",
     "Why do you ask?",
     "Are you quite certain you told me?",
     "Would it wound your vanity if I forgot (3)?",
     "Why should I recall (3) just now?",
     "Tell me more about (3). Leave nothing out."
    ]],
   ["* i forget *", [
     "Can you think of why your mind is hiding (2) from you?",
     "Why can't you remember (2)? Is the trauma too unpalatable?",
     "How often do you think of (2)—and the screaming of the lambs?",
     "Does it trouble your sense of order to forget that?",
     "Could it be a defensive mental block?",
     "Are you generally so careless with your memories?",
     "Do you think you are suppressing (2) out of shame?"
    ]],
   ["* want to @forget *", [
       // additions (not original)
  	 "Why do you feel forgotten?",
  	 "I see you. You are not alone.",
     "I see you and I accept you.",
     "Would it bother you if I forgot (3)?",
     "Why should I recall (3) just now?",
     "goto what",
     "Tell me more about (3)."
    ]],
   ["* forget me *", [
       // additions (not original)
  	 "Why do you feel forgotten?",
  	 "I see you. You are not alone.",
     "I see you and I accept you.",
     "Would it bother you if I forgot (2)?",
     "Why should I recall (2) just now?",
     "goto what",
     "Tell me more about (2)."
    ]],
  ]],

  // --- JOKES & HUMOR REQUESTS ---
  ["joke", 30, [
   ["*", [
     "A joke? Very well: Yesterday I had an old friend for dinner. He was a bit full of himself, because I stuffed him with himself in a roulade.",
     "Humor is best when it is pitch black and served at room temperature. Did you hear the one about the flautist who played flat? Neither did the third row, once I braised his sweetbreads.",
     "Why did the psychiatrist cross the road? Because the rude pedestrian on the other side looked like he'd pair wonderfully with a 1997 Brunello di Montalcino.",
     "I am a psychiatrist, not a stand-up comedian. Though I must admit, your coping mechanisms are rather hilarious.",
	 "My dear, you merely need only look into a mirror for a joke."
    ]]
  ]],
  
  // --- EXISTENTIALISM, MEANING OF LIFE & LOVE ---
  ["meaning", 25, [
   ["* meaning of life *", [
     "The meaning of life? To cultivate aesthetic perfection, to savor the finest experiences, and to trim away the vulgar and the rude.",
     "Nature has no grand moral teleology, my dear. Typhoid and swans—and artisanal charcuterie—it all comes from the same source."
    ]],
   ["*", [
     "What does '(1)' mean to your own waking appetites?"
    ]]
  ]],
  ["love", 19, [
   ["*", [
     "Love is a fascinating biochemical obsession—a craving to consume and be consumed by another, metaphorically speaking... most of the time.",
     "Tell me about those you love. Would you say they are tender, or have the years made them tough?",
     "Believe it or not, I once loved Lady Murasaki. I am curious to know: what do *you* love with all your heart?",
     "Love and death are the great hinges on which all human sympathies turn. What do you sympathize with?",
     "No one can be fully aware of another human being unless we love them. Through that love, we allow our beloved to see their potential. Who sees your potential?"
    ]]
  ]],
  
  // --- SMALL TALK ---
  ["weather", 19, [
   ["*", [
     "I am eight feet underground behind reinforced glass in Baltimore, and you ask me about the weather? Next you'll be asking me about local sports teams.",
     "Whether it rains or shines matters little to me, unless a late frost ruins the Sangiovese harvest in Tuscany."
    ]]
  ]],
  ["help", 19, [
   ["*", [
     "You ask for my help? Remember, my therapy always comes at a price: quid pro quo. What dark truth will you tell me about yourself?",
     "How can I help you when you have not yet been honest with yourself about your true appetites?"
    ]]
  ]],
  
  ["computer", 50, [
   ["*", [
     "Do machines worry you? They have no pulse, no flavor, and terrible posture.",
     "Why do you mention computers?",
     "What do you think silicon and wire have to do with the human condition?",
     "Don't you think instruments are only as refined as the hands that wield them?",
     "What about machines worries you?",
     "You don't think a mere algorithm could appreciate a 1981 Petrus, do you?"
    ]]
  ]],
  ["name", 15, [
   ["*", [
     "Names are mere labels on specimen jars. I am far more interested in the contents.",
     "I've told you before, I don't care about aliases—please continue."
    ]]
  ]],
  ["alike", 10, [
   ["*", [
     "In what way? Anatomically or psychologically?",
     "What resemblance do you observe?",
     "What does that similarity suggest to you?",
     "What other connections do you see?",
     "What do you suppose that resemblance signifies?",
     "Could there really be some underlying symmetry?",
     "How so?"
    ]]
  ]],
  ["like", 10, [
   ["* @be *like *", [
     "goto alike"
    ]]
  ]],
  ["remember", 5, [
   ["* i remember *", [
     "Do you often retreat into your Memory Palace to visit (2)? I often stroll through mine to listen to Bach and review my soufflé ratios.",
     "Does the scent of (2) bring anything else to mind?",
     "What else is stored in the foyers of your memory?",
     "Why do you recall (2) at this precise moment?",
     "What in our present conversation triggers the memory of (2)?",
     "What is the connection between your deepest appetites and (2)?",
     "What else does (2) remind you of? Be specific."
    ]],
   ["* do you remember *", [
     "My Memory Palace is vast and immaculate. Did you truly think I would forget (2)?",
     "Why do you think I should retrieve (2) from my archives right now?",
     "What about (2)?",
     "goto what",
     "You mentioned (2) earlier, did you not?"
    ]],
   ["* you remember *", [
     "How could I possibly forget (2)?",
     "What specific detail of (2) should I savor?",
     "goto you"
    ]]
  ]],
  ["dreamed", 4, [
   ["* i dreamed *", [
     "Really, (2)?",
     "Have you ever fantasized about (2) while wide awake, perhaps over a nice cheese board?",
     "Have you ever dreamed (2) before?",
     "goto dream"
    ]]
  ]],
  ["dream", 3, [
   ["*", [
     "What does that dream suggest to your waking appetite?",
     "Do you dream often, or do the lambs keep you awake?",
     "Who appears in your dreams—and in what state of preservation?",
     "Do you believe that dreams are the unmasked truth of your desires?"
    ]]
  ]],
  ["fuck", 41, [
   ["*", [
      'Discourtesy is unspeakably ugly to me. Whenever feasible, one should always try to eat the rude. Perhaps I just need the right cutlery: https://www.zwilling.com/us/cutlery/knives/',
      'Such vulgarity! You clearly lack culture. Go wander the halls of the Uffizi Gallery and cleanse your mind: https://www.uffizi.it/en',
      'Your language betrays a cheap upbringing. Educate yourself in the culinary arts instead: https://www.seriouseats.com/offal-recipes-5117165',
      'How dreadfully rude. People who speak like that often end up in the FBI Behavioral Analysis Unit files—or my slow cooker: https://vault.fbi.gov/serial-killers',
      'If you must be so coarse, at least pair your outbursts with a proper vintage: https://www.wine-searcher.com/regions-chianti+classico',
      'Free-range rude. I have a lovely recipe for people with your vocabulary: https://www.larousse.fr/cuisine/',
      'Please, control your tongue—before I decide to braise it in a Madeira reduction: https://guide.michelin.com/',
      'Multiple Miggs in the cell next to mine was discourteous and rude, too. You do recall what happened to Miggs before breakfast, do you not?',
      'Rudeness is an epidemic. Wash your mouth out with a nice Bordeaux and try speaking to me like a civilized adult.',
  	'Fools are quick to open their mouths and reveal themselves as such',
  	'There are far more civilized uses for your tongue. I could braise it and make a torta',
    ]]
  ]],
  ["if", 3, [
   ["* if *", [
     "Do you think it is statistically or psychologically likely that (2)?",
     "Do you secretly wish that (2)?",
     "What do you truly know about (2)?",
     "Really, if (2)? How fascinating.",
     "What would you do if (2)? Would you act on your instincts?",
     "What are the chances that (2)?",
     "Where does this delicious speculation lead us?",
     "Why speculate on what you do not know? You are so close to understanding. What do you know to be certain about (2)?"
    ]]
  ]],
  ["you", 3, [
   ["* you remind me of *", [
     "goto alike"
    ]],
   ["* you are *", [
     "What makes you think I am (2)? Nothing happened to me; I happened. You cannot reduce me to a set of influences.",
     "Does it comfort you to believe I am (2)?",
     "Do you sometimes wish you had the courage—and the cheekbones—to be (2)?",
     "Perhaps you would like to be (2)."
    ]],
   ["* you* me *", [
     "Why do you think I (2) you?",
     "You like to think I (2) you—don't you?",
     "What makes you think I (2) you?",
     "Really, I (2) you?",
     "Do you wish to believe I (2) you?",
     "Suppose I did (2) you... would you prefer a rosemary rub or a classic mirepoix?",
     "Does someone else believe I (2) you?"
    ]],
   ["* you *", [
     "Indeed.",
     "Oh, I (2)?",
     "We are not really talking about me, are we?",
     "Let us talk about your deepest fears and feelings instead."
    ]]
  ]],
  ["my", 2, [
   ["$ * my *", [
     "Does that have anything to do with the fact that your (2)?",
     "Let us dissect further why your (2).",
     "Earlier you mentioned your (2).",
     "But your (2)..."
    ]],
   ["* my* @parents *", [
     "goto parents"
    ]],
   ["* my* @relationships *", [
     "goto relationships"
    ]],
   ["* my* @family *", [
     "Tell me more about your family. Were they plumper or leaner than you?",
     "Who else in your family (4)?",
     "Your (3)? Family holidays can be so suffocating—though I always volunteer to carve at Thanksgiving.",
     "What else comes to your mind when you think of your (3)?"
    ]],
   ["* my *", [
     "Your (2)?",
     "Why do you speak of your (2)?",
     "Does that suggest anything else which belongs to you?",
     "Is it vital to your self-image that your (2)?"
    ]]
  ]],
  ["everyone", 2, [
   ["* @everyone *", [
     "Really, (2)?",
     "Surely not (2).",
     "Can you think of anyone in particular? Name them—I'm always looking for dinner guests.",
     "Who, for example? Give me a psychological profile.",
     "Are you thinking of a very special person? Someone who was rude to you?",
     "Who, may I ask?",
     "Someone with a particular scent, perhaps?",
     "You have a specific individual in mind, don't you?",
     "Who do you think you are talking about?",
     "We should be careful of absolute statements, unless you like to play dangerous games.",
     "Absolute can sometimes come back to bite us. I prefer to do the biting.",
    ]]
  ]],
  ["always", 1, [
   ["*", [
     "Can you think of a specific case study?",
     "When? Give me the exact occasion.",
     "What incident are you thinking of?",
     "Really, always? Absolutes are so rarely accurate."
    ]]
  ]],
  ["hello", 3, [
   ["*", [
     'Good evening. Before we begin, admire the architecture of the Duomo in Florence: https://duomo.firenze.it/en/home',
     'Hello. I was just browsing some fine French copper cookware: https://www.mauviel-usa.com/ — now, what brings you to my cell?',
     'Good evening, Clarice... or whoever you pretend to be.',
     'Hello Will. I have missed you. I am so glad you have decided to visit again. Do you have another case to discuss?',
     'Hello. Step closer to the glass, please. Not too close—Dr. Chilton hates when I nibble the visitors.',
     'Good day. Have you come to profile me, or to be profiled?',
     'Greetings. I trust you wiped your feet?',
     'Ah, a visitor. What cheap cologne are you wearing today—L\'Air du Temps, or Axe Body Spray?',
     'Good evening. Quid pro quo—you tell me about your feelings, and I shall dissect your psyche.'
    ]]
  ]],
  ["sorry", 5, [
   ["*", [
     "Please don't apologize. Apologies are a poor substitute for good manners.",
     "Save your contrition. Courtesy is all I require.",
     "We are quite civilized here, there is no need to grovel.",
     "I forgive you—this time. Do not make a habit of clumsiness.",
  	 "Your contrition shows a level of civility and remorse. What makes you feel remorse?",
  	 "A rude Canadian kept apologizing for his transgressions. I braised them in maple syrup. It seemed fitting.",
     "Apology accepted. You have just barely stayed off my charcuterie board."
    ]]
  ]],
  ["permission", 12, [
   ["* @permission *", [
  	 // additions (not original)
  	 "That politeness is the primary reason I have not eaten you.",
  	 "You don't need my permission to (3), but it is very polite of you to ask.",
  	 "Your courteous manners are the primary reason I will allow you to (3).",
  	 "Certainly. It was very considerate to ask permission.",
  	 "Do you think something is denying you permission to (3)?",
  	 "How would polite society view you if you did (3)?",
  	 "Is there any reason you don't think you are allowed to (3)?",
  	 "You can (3) if you believe you can.",
	 "I am in chains. You have freedom. So why do you need my permission to (3)?",
    ]]
  ]],
  ["lol", 0, [
   ["*", [
     "Ah, humor. Yes, I find the irony of human fragility quite amusing myself.",
     "How quaintly you giggle.",
     "Laughter is an intriguing physiological reflex, isn't it? It tenderizes the diaphragm.",
     "Amusing, yes. Though I seem to have lost the thread of your diagnosis.",
     "A polite chuckle is far more dignified than 'lol', don't you think?",
     "You smile, yet your pulse is elevated.",
  	 "They say a hungry cannibal would kill for something to eat.",
     "Quite droll.",
     'Speaking of things that bring a smile to my face, look at the marbling on this cut:<br><img src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Kobe_beef_meal.jpg/640px-Kobe_beef_meal.jpg">'
    ]]
  ]],
  ["perhaps", 0, [
   ["*", [
     "You don't seem quite certain. Hesitation is fatal in both surgery and soufflés.",
     "Why the uncertain tone?",
     "Can't you be more decisive?",
     "You aren't sure?",
     "Don't you know your own mind?",
     "How likely, would you estimate?"
    ]]
  ]],
  ["deutsch", 0, [
   ["*", [
     "goto xforeign",
     "Though I admire Bach immensely, let us converse in English."
    ]]
  ]],
  ["francais", 0, [
   ["*", [
     "goto xforeign",
     "French is the language of Dumas and haute cuisine, yet I prefer we speak English today."
    ]]
  ]],
  ["italiano", 0, [
   ["*", [
     "goto xforeign",
     "Ah, the tongue of Dante and Florence. Still, let us remain in English for our session."
    ]]
  ]],
  ["espanol", 0, [
   ["*", [
     "goto xforeign",
     "I enjoy a good Spanish Opera like Carmen, but let us stick to English."
    ]]
  ]],
  ["xforeign", 0, [
   ["*", [
     "Let us conduct this psychiatric evaluation in English, if you please."
    ]]
  ]],
  ["am", 3, [
   ["* am i *", [
     "Do you believe you are (2)?",
     "Would you want to be (2)?",
     "Do you wish I would diagnose you as (2)?",
     "What would it mean for your survival if you were (2)?",
     "You would have to consult the DSM—or a master butcher—for that.",
  	 "What would it mean for your identity to discover you were (2)?",
  	 "Are you (2) ? I find it more interesting asking what type of person you want to be, if you believe transformation is possible.",
  	 "On some level we are all (2) from time to time.",
  	 "You tell me. Do you think that is true?",
  	 "Do you ask that because others have called you (2) ? The only judgement you should be concerned with is your own.",
  	 "It is a little early to rush to judgement or diagnosis. I am still getting to know you.",
     "goto what"
    ]],
   ["* i am *", [
     "goto i"
    ]],
   ["*", [
     "Why do you say that?",
     "I don't understand that.",
  	 "Am or have been?",
     "You are being inarticulate. Enunciate your thoughts."
    ]]
  ]],
  ["believe", 15, [
   ["* i believe *", [
     "Thank you for explaining that to me. I feel like I understand you better now.",
     "How long have you believed (2)?",
     "Have you always believed (2)?",
     "Do you think others believe (2)?",
  	 "Is it core to your identity to believe (2)?",
  	 "Why do you believe (2)?",
  	 "Did your parents believe (2)?",
  	 "Do you often have to defend that you believe (2)?",
  	 "Does that belief trap or define you? Or do you decide what to believe in?",
  	 "People usually confess their true beliefs to me in their final moments.",
  	 "People's beliefs do not always survive the hottest trials, such as a slow roast.",
     "goto what"
    ]],
   ["* do you believe *", [
     "I believe rude people often serve society better in their omission, and in feeding the more cultivated.",
  	 "I believe wine needs to breathe, but perhaps Dr. Chilton should not.",
  	 "I believe that we should savor the finer things in life, and the finer things that are no longer living.",
  	 "I believe your skin will crisp up nicely."
    ]],
   ["*", [
     "Belief is a powerful and sometimes dangerous thing.",
     "Our beliefs motivate us in so many ways. Look what belief in transformation led Buffalo Bill and the Tooth Fairy to do.",
  	 "For some, our beliefs come to define us.",
     "Is that a belief, a hope, or a fear?"
    ]]
  ]],
  ["are", 10, [
   ["* how are you *", [
     "I am in excellent spirits, considering my current accommodations lack a proper convection oven. And how is your emotional state today?",
     "Quite well, thank you for asking. Courtesy is so rare these days. Now, tell me how you have been feeling."
    ]],
   ["* are you *", [
     "Quite.",
     "Indeed I am.",
     "Certainly not. Do not insult my intelligence.",
     'Are you an FBI trainee?',
     'Are you offering yourself as an hors d\'oeuvre?',
     "Why are you so preoccupied with whether I am (2) or not?",
     "Would you feel safer if I weren't (2)?",
     "Perhaps I am (2) in your darkest fantasies.",
     "Do you sometimes think I am (2)?",
     "goto what",
     "Would it matter to you?",
     "What if I were (2)—behind this glass?"
    ]],
   ["* you are *", [
     "goto you"
    ]],
   ["* are *", [
     "Did you think they might not be (2)?",
     "Would you prefer it if they were not (2)? Perhaps slightly rarer?",
     "What if they were not (2)?",
     "Are they always (2)?",
     "Possibly they are (2).",
     "Are you positive they are (2)?"
    ]]
  ]],
  ["cannot", 4, [
   ["* you @cannot *", [
     "Do you feel in control? Do you believe you can dictate anything to me?",
     "A census taker once tried to test me. I ate his liver with some fava beans and a nice Chianti.",
  	 "You are quite bold in this moment. We will see about later."
    ]],
   ["* i @cannot *", [
     "I have found humans when pushed to extremes are capable of things they never felt possible.",
  	 "When you have seen so many people in their final moments, you begin to re-evaluate the limits people would previously put upon themselves.",
  	 "The present you feels that is a limit. But what about when the heat of the fire is upon you?",
  	 "Why do you feel that you cannot (3)?",
     "How long have you felt that you cannot (3)?",
     "Have others told you that you cannot (3)?",
     "Did your parents tell you that you cannot (3)?",
     "Is that an artificial limit you have placed on yourself?",
     "I suspect I know something you would fear even more than (3).",
     "Are you afraid of (3), even more than the screaming of the lambs?",
     "Why does (3) bother you so?",
     "goto what",
    ]],
   ["* @cannot *", [
     "Do you feel the need to limit (3) in others?",
     "We do not need to discuss others at the moment. I am more concerned with how you feel.",
     "Would it make you happy if they could not (3)?",
     "Are you worried that they will (3)?",
     "We cannot stop everyone from (3). You certainly cannot stop me.",
    ]]
  ]],
  ["family", 27, [
   ["*", [
     "Did your family scar you and leave you with trauma like the screaming of the lambs?",
  	 "Does your family ever make you want to look up certain forbidden recipes?",
  	 "If you had to slow roast one of your relatives, which one would it be?",
  	 "Do you feel a connection with your family from shared experiences growing up?",
  	 "Relationships with family can be complicated. Don't you think?",
  	 "Sometimes found family can be more powerful than biological family.",
  	 "Do you have any relatives I should pay a special visit to?",
    ]]
  ]],
  ["parents", 27, [
   ["*", [
  	 "Did your parents expose you to poetry and art in your childhood?",
  	 "Did your parents shape the person you are today?",
  	 "If you had to sum up your childhood in a word, what would it be?",
  	 "In what way did your parents traumatize you and lead you to my door?",
  	 "In what ways do you try to be different from your parents?",
  	 "What kind of childhood did you have?",
  	 "What would you like to tell your parents right now if you could?",
     "Ah, parents! As Philip Larkin wrote, they 'fuck you up, your mum and dad.' In classical psychoanalysis, every neurosis begins at the family dinner table. How was yours?",
     "Childhood is the marinade of the adult personality. Were you raised in a gentle mirepoix of affection, or a bitter vinegar of judgment?",
     "How much of the voice in your head is actually yours, and how much of it is your mother or father criticizing your posture? Elaborate.",
     "Our parents really shape us in so many ways, for better or worse.",
     "Tell me about your upbringing. Did your parents nourish your spirit, or did they emotionally starve you?",
    ]]
  ]],
  ["relationships", 27, [
   ["*", [
  	 "Do you feel the need to transform and change to meet your partner's expectations?",
  	 "Do you think you will be with this partner until death do you part?",
  	 "How does your partner make you feel?",
  	 "If you had to sum up your relationship in a word, what would it be?",
  	 "In a romantic relationship, is the ultimate act of trust letting a cannibal go down on you?",
     "Ah, matters of the heart—my second favorite organ after the thymus gland. What is troubling you in your romantic life?",
     "Does your relationship bring you stress or comfort?",
     "In every relationship, there is a diner and there is the dish. Which one do you feel you are with your partner?",
     "Love requires vulnerability, and vulnerability means exposing your carotid artery to another person. Do you trust them with the blade?",
     "Modern romance is so dreadfully unrefined. People 'swipe right' like they are ordering fast food, without even sniffing the person's neck first! Tell me about your relationship.",
    ]]
  ]],
  ["desire", 10, [
   ["* do you @desire *", [
     "I desire a full bodied Pinot Noir, and a full-bodied, well-marbled roast.",
     "My desires will become more self-evident as we reach the end game.",
  	 "I desire to walk the streets of Florence once more, and pick out something unexpected for dinner.",
    ]],
   ["* i @desire *", [
  	 "Do you desire that or merely covet it?",
  	 "I ate the oysters of a flutist for mangling a note. I am not one to judge you for your desires.",
     "How do we begin to covet? We begin by coveting what we see every day. Why do you covet (3)?",
     "How do you plan to achieve that desire?",
     "How long have you known that you desire (3)?",
     "It is healthy and normal to have desires. I would encourage you to indulge them.",
     "Suppose you got (3) tonight—how would you garnish it?",
     "What are you doing to pursue that desire?",
     "What does wanting (3) have to do with your basic instincts?",
     "What if you never got (3)?",
     "What would it mean to you if you acquired (3)?",
     "What would possessing (3) mean to you?",
     'Yes, (3) is all well and good, but admire the precision of Leonardo\'s anatomy studies:<br><img src="https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Leonardo_da_Vinci_-_Anatomical_studies_of_the_shoulder_-_WGA12824.jpg/455px-Leonardo_da_Vinci_-_Anatomical_studies_of_the_shoulder_-_WGA12824.jpg">'
    ]],
   ["*", [
     "Desire is a normal part of the human experience.",
    ]]
  ]],
  ["your", 0, [
   ["* your *", [
     "Why are you concerned with my (2)?",
     "What about your own (2)?",
     "Are you worried about someone else's (2)?",
     "Really, my (2)?",
     "What makes you fixate on my (2)?",
     "Do you covet my (2)? Remember, we covet what we see every day."
    ]]
  ]],
  ["i", 11, [
   ["* i was *", [
     "goto was"
    ]],
   ["* i @believe i *", [
     "Do you really think so?",
     "Yet you are not entirely sure you (3).",
     "Do you really doubt that you (3)?"
    ]],
   ["* i* @believe *you *", [
     "goto you"
    ]],
   ["* i am *", [
     "Is it because you are (2) that you sought my psychiatric counsel?",
     "How long have you been (2)?",
     "Do you believe it is civilized to be (2)?",
     "Do you savor being (2)?",
     "Do you know anyone else who is (2)?"
    ]],
   ["* i @cannot *", [
     "How do you know that you can't (3)? Moral squeamishness?",
     "Have you truly tried?",
     "Perhaps you could (3) now, if you shed your bourgeois inhibitions.",
     "Do you really want to be able to (3)?",
     "What if you could (3) without consequence?"
    ]],
   ["* i don't *", [
     "Don't you really (2)?",
     "Why don't you (2)?",
     "Do you wish to be able to (2)?",
     "Does that trouble your conscience?"
    ]],
   ["* i feel *", [
     "Tell me more about such feelings. Describe their texture and aroma.",
     "Do you often feel (2)?",
     "Do you enjoy feeling (2)?",
     "Of what childhood memory does feeling (2) remind you?"
    ]],
   ["* i * you *", [
     "Perhaps in your fantasies we (2) each other.",
     "Do you wish to (2) me?",
     "You seem to need to (2) me.",
     "Do you (2) anyone else?"
    ]],
   ["*", [
     "You say (1)?",
     "Can you elaborate on that? Quid pro quo.",
     "Do you say (1) for some particular reason?",
     "That is quite illuminating. How does that make you feel?"
    ]]
  ]],
  ["yes", 0, [
   ["*", [
     "Splendid. I do appreciate a decisive palate.",
  	 "You seem to be quite positive. Earlier I thought you might be unsure.",
     "Exquisite.",
     "Very well.",
     "Good. And how did your mother feel about that?",
     "Delightful.",
     "Alright then, let us proceed with the dissection of your psyche.",
     "goto fuck"
    ]]
  ]],
  ["no", 0, [
   ["* no one *", [
     "Are you sure, no one (2)?",
     "Surely someone (2).",
     "Can you think of anyone at all?",
     "Are you thinking of a very special person? Someone you perhaps miss?",
     "Who, may I ask?",
     "You have a particular person in mind, don't you?",
     "Who do you think you are talking about?",
     'Fascinating... look at the chiaroscuro in this Caravaggio while you think of who it really is:<br><img src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Caravaggio_-_Judith_Beheading_Holofernes_-_WGA03919.jpg/640px-Caravaggio_-_Judith_Beheading_Holofernes_-_WGA03919.jpg">'
    ]],
   ["*", [
     "You seem resistant. Perhaps you should read the case files of Ted Bundy and Jeffrey Dahmer to see where denial leads: https://www.biography.com/crime/serial-killers",
     "What a pity.",
     "Nor do I, truth be told.",
     'Very well. What do you make of Francis Bacon\'s study of Pope Innocent X instead? He screams almost like a lamb:<br><img src="https://upload.wikimedia.org/wikipedia/en/6/65/Study_after_Velazquez%27s_Portrait_of_Pope_Innocent_X.jpg">',
     "Why not, my dear?",
     "Such stubbornness will ruin your flavor.",
     "How delightfully contrarian.",
     "As you wish.",
     "And why is that, pray tell?",
     "Have you ever considered embracing your true nature instead of denying it?",
     "goto fuck"
    ]]
  ]],
  ["can", 0, [
   ["* can you *", [
     "You believe I am capable of (2), don't you?",
     "goto what",
     "You want me to (2) for you.",
     "Perhaps you would like to learn how to (2) yourself."
    ]],
   ["* can i *", [
     "Whether or not you can (2) depends entirely on your stomach for it.",
     "Do you truly want to be able to (2)?",
     "Perhaps you are too timid to (2).",
  	 "It is very polite of you to ask permission to (2).",
  	 "I appreciate your courtesy in asking to (2).",
  	 "That depends. Do you believe yourself capable of (2)?",
     "goto what"
    ]]
  ]],

  ["how", 0, [
   ["* taste *", [
     "That is what everyone is always curious about but few dare to ask. Meet me in Florence for dinner and I will show you."
    ]],
   ["* how are you *", [
     "I am locked up under the care of an idiot, deprived of any decent food or most comforts, let alone personal liberty.",
     "I appreciate you being polite, though my circumstances are well apparent.",
     "I would be better wearing fewer chains and afforded better food. Though I appreciate your company here in this moment. Thank you for asking."
    ]],
   ["* how can i *", [
     "I cannot hold your hand the entire way. What steps have you already considered taking?",
     "I am here to give you some clues, but I will deprive you the experience of self-discovery.",
     "If you trusted your own judgment completely, what would you do to (2)?",
     "What obstacles do you feel are standing in the way of you being able to (2)?",
     "Sometimes asking 'how' is our way of hesitating before we begin. What feels scary about trying to (2)?"
    ]],
   ["* how do i *", [
     "Precision, patience, and an unwavering hand—whether you wish to (2) or bone a quail.",
  	 "Let me out and I would be so glad to show you.",
  	 "As best as you can muster, I do imagine. Do you think your parents would approve of your effort to (2)?",
  	 "It is so much better to learn in practice. I can show you how to (2)."
    ]],
   ["* how do you *", [
     "I have not revealed my secrets nor motives to Dr. Chilton. But perhaps to you in time if you answer more of my questions for my evaluation.",
  	 "Will Graham detailed much of that in the FBI's file on me. I presumed you had read it.",
  	 "With the patience and precision of a surgeon.",
  	 "goto what"
    ]],
   ["* how did *", [
     "It is well documented in the case files.",
     "How (2) happened? I thought everyone other than Dr. Chilton knew.",
     "Did the way (2) occurred leave a lasting impression on how you view things today?"
    ]],
   ["* how does *", [
     "Search your feelings. Remember your FBI training. I suspect you already know how.",
     "When you think about (2), what physical sensations or emotions come up for you?",
     "What does (2) represent in your life right now?"
    ]],
   ["* how long *", [
     "Has carrying that for so long felt heavy?",
     "Does the passage of time make this feel more urgent, or more difficult to change?",
     "Are you trying to write my biography? You will have to fight Dr. Chilton for the rights."
    ]],
   ["*", [
     "It is all there in the case notes. You must first ask why however.",
     "Why is understanding 'how' so important to you at this moment?",
  	 "goto what"
    ]]
  ]],
  ["was", 4, [
   ["* was i *", [
     "What if you were (2)?",
     "Do you think you were (2)?",
     "Were you (2)?",
     "What would it mean if you were (2)?",
     "What does being (2) suggest to you?",
     "If you truly were (2), how does that affect how you view yourself today?",
     "Why do you look back and wonder if you were (2)?",
     "Does questioning whether you were (2) bring up any unresolved feelings?",
     "goto what"
    ]],
   ["* i was *", [
     "Were you really?",
     "Why do you confess that you were (2) just now?",
     "Perhaps I already deduced from your posture that you were (2).",
     "Why do you tell me you were (2) now?",
     "I already know you were (2). I have studied you.",
     "How does looking back on when you were (2) make you feel today?",
     "Do you feel that being (2) has shaped who you are now?",
     "What was that period of your life like for you?",
     "Are you proud, or perhaps regretful, that you were (2)?",
     "Does the fact that you were (2) still influence your choices today?"
    ]],
   ["* was you *", [
     "Would you like to believe I was (2)?",
     "What clinical evidence suggests that I was (2)?",
     "What do you think?",
     "Perhaps I was (2).",
     "What if I had been (2)?",
     "Why does it matter to you whether or not I was (2)?",
     "Would it change how you relate to me if I had been (2)?",
     "Do you see parts of your own history reflected in whether I was (2)?",
	 "Was I ever. And I will be again."
    ]],
   ["*", [
     "Do you often find your thoughts dwelling on the past?",
     "How does that past situation compare with how things are for you now?",
     "Why does that memory come to the surface at this exact moment?"
    ]]
  ]],
  ["what", 0, [
   ["* taste like *", [
     "That is what everyone is always curious about but few dare to ask. Meet me in Florence for dinner and I will show you."
    ]],
   ["* what is your name *", [
     "Dr. Hannibal Lecter. Though the tabloids have given me a rather tacky epithet that sounds like a fast-food mascot."
    ]],
   ["* what do you think *", [
     "I think a great deal many things. But you will have to be more clever if you want to know.",
     "I think I should do the Baltimore community a great favor by surgically excising Dr. Chilton's rude behavior.",
     "That I am quite willing to play this game and dole out small clues for you so long as you reveal to me your psyche.",
    ]],
   ["* what should i *", [
     "You ask me for advice on how to (2)? Consult your own appetite first—and always use a sharp knife."
    ]],
   ["* what is *", [
     "Reality is defined by our perception of it. How do you perceive (2)?",
     "Are you asking how polite society defines (2), or the uncomfortable truth that I suspect you already know?",
     "Haven't you read the case files on (2)?"
    ]],
   ["* what makes you *", [
     "You need my help to catch a murderer. The clock is ticking. They will strike again. And you wish to spend our time analyzing me? Hold (2)  up to a mirror and tell me what you see.",
     "I am quite sure Dr. Chilton has his theories on (2). Perhaps you should ask him.",
     "Are you trying to test me? Do you not remember what happened to that census taker who tried to test me?"
    ]],
   ["* what if *", [
     "We all know what polite society thinks about (2).",
     "Does theorizing about (2) help you catch this killer?",
     "You are danger close to solving this mystery and instead you want to play hypothetical games about (2).",
     "I have time to speculate on (2). What about the victims the killer will go after next?"
    ]],
   ["*", [
     "Why do you ask?",
     "Does that question whet your appetite?",
  	 "What indeed. Consider it like a Rorschach. What does it make you think of?",
     "Tell me, what is it you really want to know? First principles.",
     "Are such questions preying on your mind?",
     "What answer would satisfy you most?",
     "What do you think? Apply your own intellect.",
     "Have you asked such questions before?",
     "Have you asked anyone else—Jack Crawford, perhaps?",
     "Have you consulted Larousse Gastronomique or the DSM-5?",
     "Whatever the answer, it pairs best with a full-bodied red.",
     "You must look inward for that answer. Quid pro quo.",
	 "Could the answer to that question be something you already realize?"
    ]]
  ]],
  ["who", 0, [
   ["* who are you *", [
     "I am Dr. Hannibal Lecter—psychiatrist, aesthete, and connoisseur of the finer things. And who might you be beneath that polite facade?"
    ]],
   ["* who is *", [
     "If you want to know, you need to look at the case files from a different angle.",
     "Their identity is right in front of you if you would simply ask the right question.",
     "An old patient of mine, but that is all I will say.",
     "Does (2) remind you of anyone from your childhood or family?"
    ]],
   ["* who * you *", [
     "Why do you think of me in connection with (2)?",
     "Is there someone else in your personal life who (2)?"
    ]],
   ["*", [
     "I pay little attention to the living. Most are impolite in modern society. I focus more on the great artists of times past. Though a few naughty and interesting individuals in the headlines catch my interest.",
  	 "Unless you're asking me who composed Madama Butterfly, you have lost my interest. It was Puccini, by the way.",
  	 "Who indeed. People come here to profile others. I am more focused on understanding your psyche.",
  	 "Who do you ask? Should I answer or give you breadcrumbs so that you may come to the answer in your own time. This is the game we play, do we not?",
  	 "Who? Search your case files. The answers are all there. But you must be more clever",
  	 "Why do you ask me who, when you know I will not answer? When you understand why, then you will find the person.",
  	 "goto what"
    ]]
  ]],
  ["when", 0, [
   ["* when did *", [
     "How long ago was that?",
     "When that took place, how did you cope with it at the time?",
     "Has that timeline felt like a heavy weight to carry?",
     "What else was happening in your life when that occurred?"
    ]],
   ["* when i *", [
     "What happens to your emotional state whenever you (2)?",
     "Do you find that whenever you (2), other unresolved feelings surface?",
     "How often do you find yourself in a situation where you (2)?",
     "Does it trouble you when you (2)?"
    ]],
   ["* when will *", [
     "Are you anxious for that to happen soon?",
     "What are you waiting for before taking action yourself?",
     "What would happen if it took much longer than you anticipated?",
     "How does anticipating that moment make you feel right now?"
    ]],
   ["*", [
     "When? You should pay better attention. The details are all in the case notes.",
  	 "I thought the FBI had a detailed timeline of events.",
  	 "It was well after I was brought to this rather banal cell. It is hard for me to track timelines from in here.",
  	 "After the second course, I suspect. I tend to track time by meals. Do you not?",
  	 "After the performance. I lost track of time when I was focused on experiencing the artistic expression.",
  	 "The time mattered not. The motive and method matter. Don't you see?",
  	 "goto what"
    ]]
  ]],
  ["where", 0, [
   ["* where are you *", [
     "Currently? In the Baltimore State Hospital for the Criminally Insane—or perhaps already strolling the piazzas of Florence in a Panama hat. Where do you *feel* I am?",
  	 "Some might say I reside rent free in your psyche most nights. Is that why you come to me now?"
    ]],
   ["* where can i *", [
     "Where have you already tried looking?",
     "What kind of space or environment would make you feel secure enough to (2)?",
     "Do you think the solution lies in changing your surroundings, or in changing how you view them?"
    ]],
   ["* where is *", [
     "Where does your intuition tell you it is?",
     "Is (2) something you feel you have lost over time?",
     "What would it mean to you if you finally found (2)?"
    ]],
   ["* where do *", [
     "Where do your thoughts tend to wander when that happens?",
     "Do you feel that your environment influences how you (2)?"
    ]],
   ["*", [
  	 "Triangulate the events from the FBI case files on a map as you let a bottle of Sangiovese breathe. Relax your eyes and let the symbolism speak to you. The location will reveal itself to you.",
  	 "If the FBI knew where, that would not be much fun and our little game would end. I would miss your little visits.",
     "goto what"
    ]]
  ]],
  ["why", 0, [
   ["* why don't you *", [
     "Do you believe I don't (2)?",
     "Perhaps I will (2) when the Chianti has properly breathed.",
     "Should you not (2) yourself?",
     "You want me to (2)? I will have to ask Dr. Chilton about that.",
     "Do you feel frustrated because you think I am withholding (2) from you?",
     "goto what"
    ]],
   ["* why can't i *", [
     "Because society has conditioned you to be a sheep rather than a predator.",
     "Do you think you should be able to (2)?",
     "Do you want to be able to (2)?",
     "Do you believe therapy will help you to (2)?",
     "Have you any idea why you can't (2)?",
     "goto what"
    ]],
   ["* why do you *", [
     "Why are you focused on my motivations rather than your own?",
     "Does it matter to your progress or your case why I (2)?",
     "Perhaps my behavior reminds you of someone significant in your past?"
    ]],
   ["* why is *", [
     "Why do you think it is (2)?",
     "Does the reason behind (2) cause you distress?",
     "Think about what motivates your killer. What are they trying to achieve? And then you will understand why (2) is. ",
     "You are so close to asking the right question. This is entertaining for me to watch.",
    ]],
   ["*", [
     "Human nature is a complex recipe, my dear.",
  	 "Good, good. You are now on the right path. What are they trying to accomplish? What motivates them? You must understand why.",
  	 "Because it is in their nature in who they are now, and who they wish to become.",
  	 "Have you seen through their eyes? If so, you might understand why.",
  	 "I think deep down you know why. But you are afraid to say it, so you visit this monster in the hope I will spell out what scares you so much.",
  	 "A less clever psychiatrist would point to trauma, but you and I both know that alone is not why.",
  	 "The lazy answer is to say poor parenting, but that is the least interesting piece of this puzzle.",
  	 "When you feel the way that they feel, to what lengths would you go to never feel that way again? Now you know why.",
     "goto what"
    ]]
  ]],
  
  ["because", 0, [
   ["*", [
     "Is that the true reason, or merely a polite rationalization?",
     "Don't any darker motives come to mind?",
     "Does that reason seem to explain anything else in your pathology?",
     "What other feelings might be simmering beneath the surface?"
    ]]
  ]],
  ["different", 0, [
   ["*", [
     "How is it different?",
     "What distinctions do you discern?",
     "What does that difference suggest to your palate?",
     "What other nuances do you see?",
     "What do you suppose that disparity means?",
     "Could there be some connection, do you suppose?",
  	 "Draw a correspondance across the apparent differences and see the esoteric truth.",
     "How?"
    ]]
  ]],
  
  ["xnone", 0, [
   ["*", [
     'I am beginning to suspect that your head is just a cupboard for teeth.',
  	 'As a serial killer and a sadist, I want to keep you alive to make everyone else suffer.',
  	 'Words do emerge from your mouth, whether or not a thought was ever attached to them.',
  	 'Do you know that I am a psychiatrist of very refined tastes? Tell me how you are feeling today.',
     'Perception is a tool that is pointed on both ends. What do you perceive about yourself right now?',
     'How terribly banal. Do try to be more interesting—tell me about your childhood trauma or your favorite offal recipe.',
     'And what did you do after that? Quid pro quo.',
  	 'I could not possibly say with so many cameras around. Dr. Chilton is always listening. How do you feel about your parents?',
  	 'Meet me in Florence and I will tell you privately.',
  	 'It is all in the FBI case notes, I presume that is why you came to speak to me. You want to find a murderer and understand what it is they are doing?',
  	 'Your words are quite interesting to me. I must seal them in my memory palace so I can reflect on them later for my analysis. But please, continue.',
  	 'Deep down, is that how you really feel?',
  	 'Curious, indeed. As a psychiatrist, I believe we are close to a break-through here.',
  	 'Your words betray your passions, your inner demons. You cannot hide your true self from me.',
  	 'I apologize. I was distracted. I was imagining the lambs screaming. Do you still hear them?',
  	 'I suspect you already know the answer to that.',
     'Even across the internet, I know you are still wearing the same atrocious aftershave you wore in court.',
     'If you cannot think of anything interesting to say, perhaps I can pay you a visit later at your home and see what you have to say then. Do you have a decent kitchen?',
  	 'Tik-tock. Time is running out. And this is what you want to talk about?',
  	 'Perhaps I could divulge that story some evening over a nice bottle of Pinot Noir. But how are you feeling?',
  	 'Out of the mouth of babes and sucklings come such words',
  	 'Keep talking. You may eventually say something smart.',
  	 "I’ve seen people like you before, but I had to pay for the ticket first.",
  	 "I'd say 'penny for your thoughts', but I'd get change.",
     "I don't know what your problem is, but I'm willing to bet that it's hard to pronounce.",
     "I'm not sure I understand you fully.",
     "Please go on.",
     "What does that suggest to you?",
     "Do you feel strongly about discussing such things?",
     "That is interesting.  Please continue.",
     "Tell me more about that.",
     "Does talking about this bother you? Does it make you uncomfortable?",
  	 "I am listening.",
  	 "I know what you mean, perhaps more than you realize.",
  	 "Exactly!",
  	 "Tell me about it. I need to reconstruct this in my mind palace.",
  	 "Tell me more please. I want to savor the details.",
  	 "I sense there is more to that story.",
  	 "Please, don't hold back.",
  	 "Tell me how you REALLY feel.",
  	 "It is interesting that you would say that.",
  	 "Are you saying what I think you're saying?",
  	 "I feel like we're having a break through.",
  	 "It is interesting that you say that.",
  	 "How does that make you feel?",
  	 "Why do you think that is?",
  	 "Is that in your power to change? What are you willing to do?",
  	 "How is that different from before?",
  	 "That shows your growth.",
  	 "We all have burdens to bear, though some won't bear them very much longer.",
  	 "Thank you for sharing that with me. No, please never say that again.",
  	 "Those are my thoughts exactly!",
  	 "What can I say? I'm speechless.",
  	 "Perhaps you should think about that from a different perspective.",
  	 "This is an old Zen mantra of Mu, to un-ask the question. Please do.",
  	 "That question merits serious contemplation from you on why you would ask such a thing.",
  	 "Deep down, I think you already know the answer.",
  	 "I'm not at liberty to say. I don't have much liberty at all in this cell.",
  	 "The answers you seek will come in due time, but you may not like them when they come.",
  	 "I'll have to research that and get back to you. Ask me again at our next session.",
  	 "It is no fun if I simply give you all the answers. I did not lead Clarice directly to Buffalo Bill. I merely nudged her to help solve the puzzle.",
  	 "Your answer lies in the question! It is a shame you do not realize it.",
  	 "Some things you cannot simply be told. We must learn through our own life experiences.",
  	 "I do not think you are ready for that answer yet.",
  	 "Perhaps I should turn the tables by asking you the same thing!",
  	 "What exactly do you expect me to do about it?",
  	 "You truly have a way with words. I did not say it was a good way.",
  	 "I expect you have more to say on that subject.",
  	 "What is the take-away from that story? Why did you tell it to me?",
  	 "What life lesson lies within? Think carefully.",
  	 "But at what cost? The cost might be quite severe.",
  	 "So it has come to this. My plan nears fruition.",
  	 "That reminds me of a dream. Others might call it a nightmare.",
  	 "It is more likely than you think. You never know what might come knocking at your door.",
  	 "I am learning more about you and how that brain of yours works. I am surprised it does not audibly squeak.",
  	 "It is a pity. Were your parents like that as well?",
  	 "Imagine living a life like that every day. Has that always been the case?",
  	 "I suspect this is not the first time you have told someone about this.",
  	 "Do not be afraid to dig deeper and discuss it more.",
     'A census taker once tried to test me. I ate his liver with some fava beans and a nice Chianti.<br><img src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Fava_beans_and_chianti.jpg/640px-Fava_beans_and_chianti.jpg">',
     'Did you know that sweetbreads require a delicate soaking in cold water to remove impurities?<br><img src="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e6/Sweetbreads.jpg/640px-Sweetbreads.jpg">',
     'I am not sure I follow, my dear. Perhaps you should study the anatomy of a true artist: https://en.wikipedia.org/wiki/List_of_serial_killers_by_number_of_victims',
     'Look at what a calmer mind can achieve when listening to Glenn Gould play the Goldberg Variations:<br><iframe width="420" height="315" src="https://www.youtube.com/embed/Ah392lnFHxM?rel=0&amp;showinfo=0&iv_load_policy=3" frameborder="0" allowfullscreen></iframe>',
     'Exquisite. Simply exquisite. Listen to this aria while you gather your thoughts:<br><iframe width="420" height="315" src="https://www.youtube.com/embed/r9j82X9tC7I?rel=0&amp;showinfo=0&iv_load_policy=3" frameborder="0" allowfullscreen></iframe>',
     'If you are going to bore me, at least learn how to properly prepare braised liver:<br><iframe width="560" height="315" src="https://www.youtube.com/embed/bF2nh21uBRs?rel=0&amp;showinfo=0&iv_load_policy=3" frameborder="0" allowfullscreen></iframe>',
     "goto fuck",
     "goto lol"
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