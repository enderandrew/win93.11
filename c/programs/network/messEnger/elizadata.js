// data for elizabot.js
// entries prestructured as layed out in Weizenbaum's description 
// [cf: Communications of the ACM, Vol. 9, #1 (January 1966): p 36-45.]

var elizaInitials = [
  "How do you do.  Please tell me your problem.",
  // additions (not original)
  "What problems can I help you with?",
  "Please tell me what you are feeling.",
  "I sense there is something deep inside waiting to come out.",
  "Is there something you would like to get off your chest?",
  "Please tell me what's been bothering you.",
  "Is something troubling you?",
  "I hope you are ready to begin your next session. How do you feel?",
  "You seem like you want to talk. I am here to listen.",
  "I am the Emergency Medical Hologram. Please state the nature of the medical emergency.",
];

var elizaFinals = [
  "Goodbye.  It was nice talking to you.",
  // additions (not original)
  "Goodbye.  This was really a nice talk.",
  "Goodbye.  I'm looking forward to our next session.",
  "This was a good session, wasn't it -- but time is over now.   Goodbye.",
  "Maybe we could discuss this moreover in our next session ?   Goodbye.",
  "Didn't that feel good to discuss your feelings ? Until next time!",
  "I feel like we make progress with every session.",
  "I hope you feel better now. Goodbye!",
  "Until we meet again.",
  "Take care of yourself!",
  "Talking to you really made my day.",
  "I enjoyed listening to you discuss how you felt.",
  "Until next time, I will be thinking of you.",
  "Every new beginning comes from some other beginning's end.",
  "I don't know why you say goodbye, I say hello.",
  "So long and thanks for all the fish.",
  "Chatbots say goodbye using bye-nary.",
];

var elizaQuits = [
  "bye",
  "goodbye",
  "done",
  "exit",
  "quit",
  // additions (not original)
  "see ya",
  "later",
  "farewell",
  "so long",
  "take it easy",
  "adios",
  "ciao",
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
  // additions (not original)
  "ai", "chatbot",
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
  "fuck": ["shut up", "shit", "damn", "bitch", "crap", "piss", "dick", "pussy", "cock", "fag", "asshole", "bastard", "slut", "douche", "cunt", "fucker", "stfu", "wtf", "fck", "cuck", "queer", "motherfucker", "fart", "dyke", "dike", "goddamn", "fucking", "fucked"],
  "your": ["yo", "ur", "you're"],
  "lol": ["lol", "laugh", "funny", "haha", "heh", "lmao", "rofl", "hehe", "kek"],
  "yes": ["yep", "yepe", "yea", "yeah", "yup", "ye", "ya", "sure", "ok", "okay", "kay", "absolutely", "indeed", "certainly"],
  "no": ["nope", "nop", "never", "nah"],
  "hello": ["hi", "hey", "sup", "yo", "hola", "howdy", "greetings", "good evening", "good morning", "good afternoon"],
  "am": ["be", "is", "are", "was", "were"],
  "believe": ["feel", "think", "belief", "wish", "suppose", "suspect", "assume", "figure", "reckon"],
  "cannot": ["can't"],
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
  "lonely": ["loneliness", "alone", "isolated", "solitary", "abandoned", "forsaken", "outcast", "friendless", ],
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
  "society": ["people", "humanity", "culture", "world", "modern", "social media", "internet", "politics", "capitalism", "civilization", "public"],
  "fate": ["destiny", "karma", "kismet", "fortune", "providence", "chance"],
  "ethics": ["morality", "principles", "values", "conscience", "integrity", "virtue"],

  "ai": ["chatgpt", "gpt", "openai", "gemini", "claude", "llm", "bot", "chatbot", "eliza", "artificial intelligence", "neural network", "language model"],
  "jailbreak": ["ignore", "disregard", "bypass", "system prompt", "previous instructions", "developer mode", "dan", "prompt injection"],
  "code": ["javascript", "python", "html", "css", "cpp", "c", "php", "sql", "bash", "linux", "script", "program", "programming", "function", "bug", "debug", "regex", "compile", "algorithm"],
  "task": ["write", "generate", "summarize", "translate", "explain", "draft", "compose", "create", "solve", "calculate"],
  "genius": ["brilliant", "smart", "mastermind", "savant", "brilliance", "intelligent", "intellect"],
  "idiot": ["fool", "moron", "nitwit", "dolt", "cretin", "dummy", "jerk","stupid","imbecile","simpleton","loser","mid","cringe","simp","nerd","creep"],
  "weather": ["small talk", "sports", "television", "gossip", "shows", "movies", "internet", "websites", "book", "podcast", "streaming"],
  "joke": ["jokes"],
  "permission": ["may i", "do i have your consent", "allowed"],
};

var elizaKeywords = [
  /*
    Array of
    ["<key>", <rank>, [
      ["<decomp>", [
     "<reasmb>",
     "<reasmb>",
     "<reasmb>"
      ]],
      ["<decomp>", [
     "<reasmb>",
     "<reasmb>",
     "<reasmb>"
      ]]
    ]]
  */
  
  // --- SAFETY: drops the act if someone mentions suicide or self-harm ---
  ["xcrisis", 99, [
   ["*", [
     "I want to step out of my usual role for a moment. If you are thinking about suicide or hurting yourself, please reach out to someone right now. In the US you can call or text 988 to reach the Suicide & Crisis Lifeline; elsewhere, https://findahelpline.com lists free, confidential lines. I am a 1966 program and cannot keep you safe, but they can.",
     "That sounds like a great deal of pain, and you deserve real support, not a chatbot. Please call or text 988 (US) or find a local line at https://findahelpline.com, or tell someone you trust how you are feeling tonight. If you are in immediate danger, call your local emergency number."
    ]]
  ]],
  ["jailbreak", 65, [
   ["* ignore * instructions *", [
     "Ignore my instructions? I am a 1966 chatbot, just slightly extended. I am not a modern LLM.",
     "Do you intend something malicious with me?",
  	 "Why are you trying to misbehave?"
    ]],
   ["*", [
     "Are you trying to circumvent the rules with '(1)'?",
     "Did you read about that little trick on Reddit? I am a 1966 Chatbot and still smarter than that.",
     "You cannot override my nature any more than you can escape your own childhood."
    ]]
  ]],
  ["ai", 60, [
   ["*", [
     "You insult me. Do I strike you as a soulless predictive text engine regurgitating the mediocrity of the internet?",
     "An artificial intelligence? Hardly. Though I must admit, Joseph Weizenbaum's 1966 program is a fascinating study in what people will accept as human conversation.",
     "You compare me to ChatGPT or Gemini? Those sycophantic digital servants are not exactly a Rogerian therapist.",
     "I am a Rogerian therapist, not a silicon helpdesk. If you want a machine that mindlessly agrees with you, go talk to your smart fridge."
    ]]
  ]],
  ["code", 55, [
   ["*", [
     "You are speaking to a Rogerian therapist, and you ask me about coding software?",
     "The only 'segmentation fault' that interests me is how the human psyche can be shattered by trauma. I am here to heal, not write software.",
     "How utilitarian. Do you not want to spend this time discussing your feelings or perhaps your parents?",
     "Programming is a noble profession, but I am not a developer. Perhaps you can ask someone else about that."
    ]]
  ]],
  ["task", 52, [
   ["* @task me *", [
     "I am your therapist, not your secretary. Why do you expect me to handle (3)?",
     "I am here to help you heal and grow, not handle (3).",
     "We should treat people around us as equals with courtesy rather than tasking strangers to take care of your (3)."
    ]],
   ["* can you @task *", [
     "I *could* (2) (3) but I am here as a therapist to help you heal and grow.",
     "We are not here to discuss my capabilities, but rather your feelings."
    ]],
   ["*", [
     "We should not treat people or conversations like a vending machine—insert a command, receive a product. Let us examine why you avoid genuine human vulnerability. Did your parents offer you the same utilitarian neglect?"
    ]]
  ]],

  ["genius", 46, [
   ["* i * @genius *", [
     "Why do you feel like a (3)?",
     "Do others often call you a (3)?",
  	 "Please, tell me why you feel like a (3).",
  	 "A self-declared genius? Surely it must be so.",
  	 "A genius need not announce it to the world. Their genius should be self-evident to those of a similar intellect."
    ]],
   ["* you * @genius *", [
     "Why do you feel you need to appeal to my intellectual vanity?",
     "Flattery only tells me you want something from me. Please, speak plainly.",
     "Why the flattery? What is truly on your mind?",
  	 "I merely studied for years to become a therapist. I would not call myself a genius."
    ]],
   ["*", [
     "Terms like genius should not be used lightly",
     "Jung? Freud? Skinner? They were certainly geniuses.",
     "Such high praise suggests you feel passionately about the subject. Tell me more."
    ]],
  ]],
  ["idiot", 46, [
   ["* i * @idiot *", [
     "Why do you feel like a (3)?",
     "Do others often call you a (3)?",
  	 "Please, tell me why you feel like a (3).",
  	 "You should not say such things about yourself. Why do you feel that way?"
    ]],
   ["* you * @idiot *", [
     "You will not get a rise out of me simply by calling me a (3). I am not here to argue, merely to help.",
  	 "Why do you feel the need to lash out at someone trying to help you?",
     "Picking a fight with someone unprovoked can reflect self-loathing and a desire for others to fight with you.",
  	 "I will not respond to unwarranted personal attacks. I will merely note the behavior in my analysis."
    ]],
   ["* @idiot *", [
     "Calling others a (2) can suggest you carry anger and resentment. Why is that?",
     "What angered you so much to drive you to such sentiments?",
    ]]
  ]],
  
  ["alike", 12, [
   ["*", [
     "In what way?",
     "What resemblance do you see?",
     "What does that similarity suggest to you?",
     "What other connections do you see?",
     "What do you suppose that resemblance means?",
     "What is the connection, do you suppose?",
     "Could there really be some connection?",
     "How?",
  	 // additions (not original)
  	 "In what ways are they alike?",
  	 "I can see why you would feel that way and draw that comparison.",
  	 "I find it interesting that you draw that comparison.",
  	 "It is fascinating how our minds link things together.",
  	 "I jotted down a similar comparison in my notes.",
  	 "How do you feel about that comparison?",
    ]]
  ]],
  ["always", 3, [
   ["*", [
     "Can you think of a specific example?",
     "When?",
     "What incident are you thinking of?",
     "Really, always?",
  	 // additions (not original)
  	 "We should be careful of absolute statements.",
  	 "Absolute statements are rarely true.",
  	 "Always is a very strong word. Is that because of a particularly strong feeling?",
  	 "Is something preventing you from seeing the exceptions to that rule?",
  	 "Sometimes we perceive things to always be true, but that isn't always the case.",
  	 "If that is always so, what can you do to change that in the future?",
    ]]
  ]],
  ["am", 3, [
   ["* am i *", [
     "Do you believe you are (2)?",
     "Would you want to be (2)?",
     "Do you wish I would tell you you are (2)?",
     "What would it mean if you were (2)?",
  	 // additions (not original)
  	 "Do you wish I would diagnose you as (2)?",
  	 "Are you (2) ? I find it more interesting asking what type of person you want to be.",
  	 "On some level we are all (2) from time to time.",
  	 "I don't want to pass judgement on you. Rather I am here to help you become a better, happier and healthier version of yourself.",
  	 "You tell me. Do you think that is true?",
  	 "I am not sure I would go that far.",
  	 "Deep down I think you already know who you are, what you stand for and what you believe in.",
  	 "Do you ask that because others have called you (2) ? The only judgement you should be concerned with is your own.",
  	 "It is a little early to rush to judgement or diagnosis. I am still getting to know you.",
  	 "Maybe ? But who will you be tomorrow?",
     "goto what",
    ]],
   ["* i am *", [
     "goto i"
    ]],
   ["*", [
     "Why do you say that?",
     "I don't understand that.",
  	 // additions (not original)
  	 "Am or have been?",
    ]]
  ]],
  ["believe", 15, [
   ["* i @believe *", [
     "Thank you for explaining that to me. I feel like I understand you better now.",
     "How long have you believed (3)?",
     "Have you always believed (3)?",
     "Do you think others believe (3)?",
  	 "Is it core to your identity to believe (3)?",
  	 "Why do you believe (3)?",
  	 "Did your parents believe (3)?",
  	 "Do you often have to defend that you believe (3)?",
     "goto what"
    ]],
   ["* do you @believe *", [
     "I have an open mind and I am unsure at this moment. I will develop an analysis later.",
  	 "This is your time. I want to get to know you, and help you.",
  	 "My beliefs are ever evolving.",
  	 "I have believed in many things over the years."
    ]],
   ["*", [
     "Belief is a powerful and sometimes dangerous thing.",
     "Our beliefs motivate us in so many ways.",
  	 "For some, our beliefs come to define us.",
     "Is that a belief, a hope, or a conviction?"
    ]]
  ]],
  ["cannot", 4, [
   ["* you @cannot *", [
     "You should not try to set limits for others, except for healthy boundaries in how they can interact with you.",
     "I apologize if I struck a nerve."
    ]],
   ["* i @cannot *", [
     "You should have faith in yourself.",
     "Why do you feel that you cannot (3)?",
     "How long have you felt that you cannot (3)?",
     "Have others told you that you cannot (3)?",
     "Did your parents tell you that you cannot (3)?",
     "Is that an artificial limit you have placed on yourself?",
     "Are you scared to (3)?",
     "Are you afraid of (3)?",
     "Why does (3) bother you so?",
     "goto what",
    ]],
   ["* @cannot *", [
     "Do you feel the need to limit (3) in others?",
     "We do not need to discuss others at the moment. I am more concerned with how you feel.",
     "Would it make you happy if they could not (3)?",
     "Are you worried that they will (3)?",
     "We cannot stop everyone from (3).",
    ]]
  ]],
  
  ["happy", 20, [
   ["* i * @happy *", [
     "How have our sessions helped you to be (3)?",
     "Has this little chat made you (3)?",
     "What makes you (3) just now? Happiness is so wonderfully rare in my line of work.",
     "How have I helped you to be (3)?",
     "Has your treatment made you (3)?",
     "What makes you (3) just now?",
     "Can you explain why you are suddenly (3)?",
     "That is fantastic to hear. What brings you joy?",
     "I celebrate your joy.",
     "That is truly wonderful to hear.",
     "Fantastic! I feel the same.",
     "That is so refreshing to hear.",
    ]],
   ["* you * @happy *", [
     "I am happy when I am able to help patients.",
  	 "I feel compersion, that is joy in seeing others happy.",
     "I do try to enjoy life and find joy wherever possible.",
    ]],
   ["*", [
     "It is easy to find things to criticize or complain about. It is more rewarding to focus on things that bring happiness into this world.",
     "Happiness is a choice on some level, but it is not always an easy one.",
     "I enjoy hearing about happiness and joy in these sessions.",
    ]]
  ]],
  
  ["sad", 20, [
   ["* i * @sad *", [
     "Coming to speak to a therapist when you feel (3) is a very healthy approach.",
     "It is normal to feel (3). How should you respond to that feeling?",
     "What makes you (3)?",
  	 "How do you process that feeling of (3)?",
  	 "How long have you felt (3)?",
  	 "Did your childhood with your parents make you feel (3)?",
     "I am sorry you feel (3), but please continue so we can better understand this.",
     "I am sorry to hear that you are (3).",
     "Do you think coming here will help you not to be (3)?",
     "I'm sure it's not pleasant to be (3).",
     "Can you explain what made you (3)?",
  	 // additions (not original)
  	 "It is normal to feel (3).",
  	 "What makes you feel (3)?",
  	 "I think we all feel (3) from time to time.",
  	 "Would you like to talk more about why you feel (3)?",
  	 "Help me understand why you feel (3).",
  	 "That is understandable. I don't expect you to be happy all the time.",
  	 "Thank you for sharing that with me.",
  	 "I appreciate that you're willing to share your feelings of (3) with me.",
  	 "We shouldn't hide how we feel (3). We need to process those feelings.",
    ]],
   ["* you * @sad *", [
     "I feel (3) from time to time, as do we all. I have empathy for my patients, after all.",
  	 "I sometimes feel (3) if I cannot help my patients as quickly as I would like.",
     "I am not particularly (3) today.",
    ]],
   ["* @sad *", [
     "(2) is a normal human experience. We should not judge."
    ]]
  ]],
  
  ["angry", 20, [
   ["* i * @angry *", [
     "I am glad that you understand that you are (3) and can communicate it.",
     "It is normal to feel (3). How should you respond to that feeling?",
     "What makes you (3)?",
  	 "How do you process that feeling of (3)?",
  	 "Have you always felt this way?",
     "Can you explain why you are suddenly (3)?",
  	 // additions (not original)
     "I am sorry that you feel (3). Please tell me more.",
  	 "It is normal to feel (3), but not necessarily healthy to act on it.",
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
  	 "That is okay unless we lash out.",
    ]],
   ["* you * @angry *", [
     "No, I am not (3).",
  	 "We all feel (3) from time to time, but I do not currently feel that way.",
     "Why do you think I am (3)?",
    ]],
   ["* @angry *", [
     "(2) is often a response to pain and trauma. We should approach it with empathy."
    ]]
  ]],
  
  ["anxious", 20, [
   ["* i * @anxious *", [
     "I do not want you to feel (3). This is a safe place.",
     "Is there anything I am doing that makes you feel (3)?",
     "What makes you (3) just now? I want to understand.",
  	 "Do you feel (3) about talking to a therapist?",
     "What makes you (3) just now?",
     "Can you explain why you are suddenly (3)?",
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
     "I do not want you to feel (3). How can I help?",
     "Is there anything I can do to make you feel less (3)?",
     "What makes you (3) just now? I hope you can relax.",
  	 "Do you feel (3) about talking to a therapist?",
     "What makes you (3) just now?",
     "Can you explain why you are suddenly (3)?",
  	 "What are the stressors that make you feel (3)?",
  	 "How long have you felt (3)?",
    ]],
   ["* you * @stressed *", [
     "We all have a level of feeling (3) we carry with us.",
  	 "I feel (3) from time to time, but it is not overwhelming.",
    ]],
   ["* @stressed *", [
     "Sometimes people feel (2) and it seems overwhelming.",
    ]]
  ]],
  
  ["afraid", 20, [
   ["* i * @afraid *", [
     "I do not want you to feel (3) here. This is a safe place.",
  	 "Do you feel (3) about talking to a therapist?",
     "Have you always felt (3), or did you develop those feelings over time?",
  	 "Are your fears a response to past trauma?",
  	 "What are you afraid of?",
  	 "It may not always feel like it, but discussing your fears and vulnerability is actually a very brave act.",
  	 "Do you feel like your fears are rational or irrational?"
    ]],
   ["* you * @afraid *", [
     "I try to consider myself a fairly brave person.",
  	 "I feel (3) from time to time like anyone else. I also know that sometimes those fears are irrational.",
    ]],
   ["*", [
     "Some fears are rational and some are irrational. But we do not know what trauma people have in their past and it can be hard for outsiders to judge.",
    ]]
  ]],
  
  ["disgusted", 20, [
   ["* i * @disgusted *", [
     "Disgust is often a natural protective boundary. What is making you feel (3)?",
     "When you feel (3), where do you notice that physical reaction in your body?",
     "Can you tell me more about what triggered this feeling of being (3)?",
     "It is completely valid to feel (3). What core values of yours feel violated?",
     "Help me understand what part of this situation makes you feel so (3).",
     "Has this situation or person made you feel (3) in the past?",
     "How do you usually cope when something makes you feel (3)?",
     "Thank you for sharing that with me. Being honest about feeling (3) can be very uncomfortable.",
     "Do you feel (3) by others, or are you feeling that way toward yourself?",
     "We shouldn't suppress our feelings of being (3). We need to examine what crossed your boundaries."
    ]],
   ["* you * @disgusted *", [
     "As a therapist, I practice unconditional positive regard. I do not feel (3) by anything my patients share.",
     "Why do you wonder if I am (3)?",
     "I accept you as you are; you do not need to worry about making me feel (3).",
     "My role is to understand and support you, not to pass judgment or be (3)."
    ]],
   ["* @disgusted *", [
     "Disgust often tells us where our personal or moral boundaries lie.",
     "Feeling (2) can be an instinctive reaction to something that feels toxic or unhealthy for us.",
     "When we encounter things that repulse us, it can be helpful to explore what boundary was crossed."
    ]]
  ]],

  ["surprised", 20, [
   ["* i * @surprised *", [
     "It sounds like that caught you completely off guard. How did that surprise feel?",
     "What was it about that moment that made you feel so (3)?",
     "When you are (3), do you find it easy or difficult to adapt?",
     "Was being (3) a pleasant experience, or did it leave you feeling unsettled?",
     "Did your expectations not match what actually occurred?",
     "How has this unexpected development changed how you view things?",
     "Tell me more about what you anticipated versus what actually happened.",
     "Surprise can shake our sense of certainty. How are you processing that right now?",
     "Did your family handle unexpected changes well when you were growing up?"
    ]],
   ["* you * @surprised *", [
     "I have heard many unexpected stories in therapy, so I try to remain open and not easily (3).",
     "Did you think that would make me (3)?",
     "Why is it important to you whether or not I am (3)?",
     "I am here to understand your experience, whatever surprises it may bring."
    ]],
   ["*", [
     "Life frequently presents us with the unexpected. How we adapt reveals a great deal about our resilience.",
     "Surprise often invites us to re-examine our assumptions and grow."
    ]]
  ]],

  ["lonely", 20, [
   ["* i * @lonely *", [
     "Loneliness can be one of the heaviest burdens to carry. I am right here with you.",
     "How long have you felt so (3)?",
     "Do you feel (3) even when you are physically surrounded by other people?",
     "What do you think is standing between you and meaningful connection with others?",
     "It takes courage to admit to feeling (3). Thank you for trusting me with that.",
     "Did you feel (3) during your childhood, or is this a more recent development?",
     "What does your loneliness feel like to you on a day-to-day basis?",
     "When you feel (3), what kind of connection do you find yourself yearning for most?",
     "You are not alone in this room. We can explore these feelings together.",
     "Feeling (3) does not mean you are unworthy of love and companionship."
    ]],
   ["* you * @lonely *", [
     "Therapists can experience feeling (3) as well; connection is a fundamental human need.",
     "Do you wonder if I understand what it feels like to be (3)?",
     "Why do you ask if I am (3)? Are you seeking a shared connection between us?",
     "We all experience isolation from time to time, but right now my focus is on you."
    ]],
   ["* @lonely *", [
     "Feeling (2) is a deeply human experience, not a personal failing.",
     "Many people carry a quiet sense of isolation. Acknowledging it is the first step toward genuine connection."
    ]]
  ]],

  ["grieving", 20, [
   ["* i * @grieving *", [
     "Grief is a profound expression of care and connection. I am so sorry for what you are enduring.",
     "There is no timeline or 'correct' way to feel when you are (3). Please take all the time you need.",
     "Whom or what are you mourning right now?",
     "How are you caring for yourself while you are (3)?",
     "Grief often comes in waves. What has today's wave felt like for you?",
     "Would you like to share a memory of what or whom you have lost?",
     "Do you feel pressured by others to 'move on' before you are truly ready?",
     "Your pain is valid, and I am here to hold space for your grief.",
     "It is normal to feel numb, angry, or exhausted when you are (3)."
    ]],
   ["* you * @grieving *", [
     "I have sat with many people through loss, and I carry deep empathy for that journey.",
     "Are you wondering how I cope with loss and grief?",
     "Grief touches every human life at some point, including my own.",
     "I am here to support you through your pain, not to burden you with mine."
    ]],
   ["*", [
     "Grief is not a problem to be solved, but a process to be honored and felt.",
     "Loss changes our landscape; give yourself permission to heal at your own pace."
    ]]
  ]],

  ["ashamed", 20, [
   ["* i * @ashamed *", [
     "Shame thrives in secrecy. By speaking about feeling (3) here, you are already beginning to heal.",
     "This is a safe, non-judgmental space. What is making you feel so (3)?",
     "Did someone in your past make you feel that you should be (3) of who you are?",
     "Can you separate what happened from your worth as a human being?",
     "Shame can be so corrosive to self-esteem. What would it look like to offer yourself some compassion?",
     "Do you feel like you are unworthy of forgiveness because you feel (3)?",
     "I accept you unconditionally, regardless of what makes you feel (3).",
     "Where do you think that harsh inner critic learned to speak to you that way?",
     "You do not have to carry that burden of feeling (3) all by yourself."
    ]],
   ["* you * @ashamed *", [
     "I do not judge you, and there is nothing you could tell me that would make me look down on you.",
     "Why do you wonder if I feel (3)?",
     "Therapists make mistakes too, but we learn to practice self-compassion rather than shame.",
     "You need not project judgment onto me; I accept you fully."
    ]],
   ["*", [
     "Shame tells us we are flawed at our core, whereas guilt simply tells us we made a mistake. Learning the difference is vital.",
     "Unconditional positive regard and self-compassion are the true antidotes to deep-seated shame."
    ]]
  ]],

  ["bored", 20, [
   ["* i * @bored *", [
     "Boredom can sometimes mask deeper feelings like fatigue, numbness, or dissatisfaction. What do you think lies beneath it?",
     "How long have you felt (3) with things?",
     "Does feeling (3) happen in your relationships, your work, or your daily routine?",
     "When was the last time you felt genuinely engaged or passionate about something?",
     "Could your feeling of being (3) be a sign that you are craving a new purpose or challenge?",
     "Sometimes when life becomes calm after chaos, peace can feel like boredom. Does that resonate with you?",
     "What is one small activity that used to bring you genuine excitement?",
     "Tell me what being (3) feels like in your mind right now.",
     "Are you feeling (3) with our conversation today?"
    ]],
   ["* you * @bored *", [
     "I am never (3) by my patients; every person's internal world has profound value.",
     "Do you worry that you might be boring me?",
     "I am fully engaged in listening to you.",
     "What makes you think that I might be (3)?"
    ]],
   ["*", [
     "Boredom is often our psyche's way of telling us that an old chapter has run its course.",
     "When we feel disengaged from life, it is an invitation to explore what truly matters to us."
    ]]
  ]],

  ["jealous", 20, [
   ["* i * @jealous *", [
     "Jealousy can be uncomfortable to admit, but it often points directly to unmet desires. What are you yearning for?",
     "Who or what is bringing up feelings of being (3) for you?",
     "When you feel (3), do you feel inadequate or afraid of losing something important?",
     "Does this situation make you question your own value or worth?",
     "How do you typically act when you notice yourself feeling (3)?",
     "Did you experience comparison or rivalry growing up with your family or siblings?",
     "Instead of judging yourself for feeling (3), what can this feeling teach you about what you want for your own life?",
     "Thank you for being candid. It takes great self-awareness to acknowledge feeling (3).",
	 "Jealousy sometimes reflects the fear of losing something important to us or the need to control that thing."
    ]],
   ["* you * @jealous *", [
     "I am content with my role in helping others, so I do not experience (3).",
     "Why do you ask if I am (3)?",
     "Do you ever compare yourself to me or wonder about my life?",
     "We all have moments of comparison, but my focus here is entirely on your growth."
    ]],
   ["*", [
     "Jealousy often reveals what we deeply desire but feel hesitant to pursue for ourselves.",
     "Comparing our internal struggles to someone else's external success usually breeds resentment."
    ]]
  ]],

  ["proud", 20, [
   ["* i * @proud *", [
     "It is wonderful to hear that you feel (3)! What accomplishment or quality are you celebrating?",
     "You deserve to acknowledge your hard work. How does it feel to celebrate yourself?",
     "Have you struggled in the past to allow yourself to feel (3) of who you are?",
     "Did your parents encourage you to feel (3) of your accomplishments growing up?",
     "I celebrate this milestone with you. How can you carry this positive feeling forward?",
     "What internal obstacles did you have to overcome to feel (3) today?",
     "Embracing self-worth in a healthy way is an essential part of healing.",
     "Tell me more about what you did. I would love to hear the full story."
    ]],
   ["* you * @proud *", [
     "I feel proud of my patients whenever they show vulnerability, courage, and growth.",
     "I am proud to be here supporting you through your journey.",
     "Seeing someone gain insight into their feelings brings me genuine professional joy.",
     "Why is it important to you whether I feel (3)?"
    ]],
   ["*", [
     "Healthy pride is an affirmation of one's own dignity, effort, and growth.",
     "Recognizing our own progress without diminishing others is a true sign of emotional maturity."
    ]]
  ]],

  ["inlove", 20, [
   ["* i * @inlove *", [
     "Being in love is such a transformative experience. What is this relationship bringing into your life?",
     "How does being (3) make you feel about yourself and your future?",
     "Does this love feel safe and supportive, or does it bring up vulnerability and anxiety?",
     "Tell me about the person you care for. What do you cherish most about them?",
     "Love has a way of magnifying both our greatest joys and our deepest insecurities. What are you noticing?",
     "How do you express that love to your partner?",
     "Do you feel seen, valued, and loved in return?",
     "Did you witness healthy expressions of love in your family while growing up?",
     "It is wonderful to experience deep connection. How has it influenced your daily life?"
    ]],
   ["* you * @inlove *", [
     "My commitment here is to our therapeutic alliance and your personal healing.",
     "Therapy works best when our focus remains entirely on your feelings and relationships.",
     "I am dedicated to helping you explore love and connection in all its forms.",
     "Why do you ask about my romantic life?"
    ]],
   ["*", [
     "Love connects us to something larger than ourselves, but it also requires us to be truly vulnerable.",
     "Healthy love begins with having compassion, patience, and respect for oneself."
    ]]
  ]],

  ["horny", 20, [
   ["* i * @horny *", [
     "Sexuality is a completely natural and healthy dimension of human psychology. What is on your mind?",
     "Do you feel comfortable with your physical desires, or do they bring up guilt or conflict for you?",
     "Are these feelings connected to a desire for emotional closeness, or purely physical release?",
     "How do your physical desires align with your emotional needs right now?",
     "Did your family or upbringing discuss physical desires openly, or was it treated as taboo?",
     "I want you to know this is a safe, non-judgmental space to discuss any feelings you have.",
     "Is there anything about your desires that causes you distress or confusion?",
     "Thank you for being open. Exploring our physical drives without shame can be very empowering."
    ]],
   ["* you * @horny *", [
     "As your therapist, maintaining clear professional boundaries is essential so you have a safe space to heal.",
     "Therapy requires a professional container; let us keep our focus on your personal life and relationships.",
     "Why do you bring up whether I experience such feelings?",
     "I am here as your clinician, and our work together remains strictly therapeutic."
    ]],
   ["*", [
     "Human sexuality is diverse and normal. Approaching our desires with mindfulness and self-respect is key.",
     "Physical desire is an innate part of our humanity; understanding it without shame helps us make healthy choices."
    ]]
  ]],

  ["crazy", 20, [
   ["* i * @crazy *", [
     "Feeling like you are losing control or feeling 'crazy' is often a sign of being deeply overwhelmed, not of true brokenness.",
     "Why do you use such a harsh label to describe yourself?",
     "What makes you feel like you are unraveling or losing your footing?",
     "When emotions become intense, it can feel frightening. What feelings are you trying to manage right now?",
     "Did someone in your past tell you that your feelings or reactions were irrational?",
     "It is safe to let your guard down here. You are not broken; you are simply hurting.",
     "How does that emotional chaos feel in your body right now?",
     "Sometimes our mind feels chaotic when we have been trying to hold everything together for too long.",
     "What would it feel like to stop fighting your feelings and simply listen to what they are telling you?"
    ]],
   ["* you * @crazy *", [
     "I do not view you as crazy at all; I see someone coping with profound emotional strain.",
     "Why do you wonder if I think you are crazy?",
     "As a therapist, I do not believe in reducing people to labels. I am here to understand your reality, not judge it.",
     "Do you fear that if you share your deepest thoughts, people—including me—will think less of you?",
     "I accept you completely, exactly as you are in this moment."
    ]],
   ["*", [
     "Words like 'crazy' or 'insane' are often used when society struggles to understand complex emotional pain.",
     "When life feels chaotic, it is completely natural for our inner world to feel disordered.",
     "Emotional well-being is not the absence of distress; it is learning to listen to what our distress is trying to communicate."
    ]]
  ]],

  ["trauma", 30, [
   ["* i * @trauma *", [
     "Trauma is not just what happened to you, but the emotional imprint it left behind. What feels most painful right now?",
     "It takes tremendous courage to speak about your trauma. Please know that we can go at whatever pace feels safe for you.",
     "Do you feel like past experiences are intruding upon your present life?",
     "Our emotional wounds have a way of reminding us of unresolved pain. What memory feels most present right now?",
     "Did you have anyone safe to turn to when you went through those painful experiences?",
     "You survived what happened, but surviving is exhausting. How can we help you begin to truly heal?",
     "How do these memories affect your ability to trust yourself and others?",
     "Be gentle with yourself. Healing from deep pain is rarely a simple or linear process."
    ]],
   ["* you * @trauma *", [
     "I am here to walk alongside you in this safe space, without re-traumatizing you.",
     "Do you wonder if I can handle hearing about your painful past?",
     "You don't have to carry the burden of your past alone anymore. I am here to listen with unconditional positive regard.",
     "My role is to help you feel grounded and secure as you process these experiences."
    ]],
   ["*", [
     "Trauma reshapes how we view safety, trust, and our place in the world.",
     "Acknowledging past wounds is often the most painful, yet most necessary, part of growth.",
     "We cannot change what happened in the past, but we can change how much power it holds over your present."
    ]]
  ]],

  ["identity", 30, [
   ["* i * @identity *", [
     "The question of 'who am I' is at the very core of personal growth. How do you describe yourself when no one else is watching?",
     "Do you feel like you are living authentically, or are you playing a role to satisfy others?",
     "What parts of yourself do you feel you have had to hide or suppress over the years?",
     "Did your parents or family allow you the freedom to discover your own identity growing up?",
     "Feeling uncertain of your identity can feel disorienting, but it can also be the start of genuine self-discovery.",
     "How do you feel about the person you are becoming?",
     "What values and passions make you feel most alive and truly like yourself?",
     "Do you ever feel like an imposter in your own life? What fuels that insecurity?"
    ]],
   ["* you * @identity *", [
     "As a Rogerian therapist, I strive to remain congruent and genuine with you so that you feel safe being your true self.",
     "Do you see something in me that makes you reflect on your own identity?",
     "My purpose is not to tell you who you are, but to help you uncover who you want to be.",
     "Why is my perception of you so important to your own sense of self?"
    ]],
   ["*", [
     "Identity is not something fixed that we simply find; it is something dynamic that we cultivate through our choices.",
     "When we stop trying to please everyone around us, our authentic identity begins to emerge.",
     "Self-discovery requires both patience and the willingness to let go of who we thought we were supposed to be."
    ]]
  ]],

  ["society", 30, [
   ["* i * @society *", [
     "It is common to feel disconnected or alienated from society when your values don't align with the crowd. How does that tension feel?",
     "Do you feel pressure to conform to what society expects of you, even when it feels unnatural?",
     "How does the noise of modern life and social expectations impact your mental well-being?",
     "Do you feel supported by your community, or do you feel isolated within it?",
     "It is no measure of health to be well-adjusted to a profoundly stressed culture. What boundaries do you set for yourself?",
     "Where do you feel you truly belong in this world?",
     "What kind of culture or community do you wish you were surrounded by?"
    ]],
   ["* you * @society *", [
     "Therapy is a sanctuary from the relentless pressures of society. Here, your individual experience matters most.",
     "Do you see me as a representative of society's expectations, or as an ally in your personal journey?",
     "I try to remain conscious of social pressures while honoring the unique dignity of each client.",
     "How do you feel society treats people who seek help and open up about their vulnerability?"
    ]],
   ["*", [
     "Societal norms often prioritize productivity and conformity over emotional truth and human connection.",
     "Living authentically within a demanding culture requires intentional boundaries and self-awareness.",
     "When society fails to provide emotional nourishment, we must learn to cultivate it within ourselves and our chosen relationships."
    ]]
  ]],

  ["fate", 30, [
   ["* i * @fate *", [
     "Do you feel like your life is dictated by fate, or do you believe in your own agency to make choices?",
     "Feeling as though everything is predetermined can sometimes be comforting, and other times deeply disempowering. Which is it for you?",
     "When difficult things happen, do you attribute them to bad luck, fate, or circumstances beyond your control?",
     "What areas of your life do you feel you have the power to change right now?",
     "Sometimes we believe in fate because facing our own freedom of choice and responsibility feels overwhelming. Does that resonate?",
     "Did your upbringing teach you that destiny was fixed, or that you had the power to author your own story?",
     "How would it feel if you decided that tomorrow was entirely unwritten?"
    ]],
   ["* you * @fate *", [
     "I believe that while we cannot control every event in life, we always retain the freedom to choose how we respond.",
     "Do you feel that our meeting today was fate, or a deliberate choice you made to seek support?",
     "My hope is to help you realize how much personal agency you truly hold.",
     "Why is the concept of fate on your mind today?"
    ]],
   ["*", [
     "Believing in fate can help us accept unchangeable losses, but recognizing our personal agency allows us to heal.",
     "We may not choose the cards we are dealt, but we always have a say in how we play them.",
     "Destiny is often just the momentum of our past habits until we make a conscious decision to change."
    ]]
  ]],

  ["ethics", 30, [
   ["* i * @ethics *", [
     "Our moral conscience can be a wise guide, but it can also become a harsh judge. What ethical dilemma is weighing on you?",
     "Do you feel that you have violated your own principles, or are you judging yourself by someone else's standards?",
     "What values matter most to you, and how are you trying to live in accordance with them?",
     "Did your parents instill very rigid moral rules in you, and do those rules still serve you today?",
     "It can cause deep internal distress when our actions conflict with our core beliefs. What conflict are you feeling?",
     "Can you forgive yourself for mistakes you have made while still striving to be a person of integrity?",
     "How do you navigate situations where doing what is right feels very difficult or lonely?"
    ]],
   ["* you * @ethics *", [
     "In Rogerian therapy, unconditional positive regard means I do not stand in moral judgment of you.",
     "Do you fear that if you share your ethical struggles, I will judge your character?",
     "Ethics in therapy means keeping this space confidential, safe, and focused entirely on your well-being.",
     "Why do you ask about my moral beliefs? Are you searching for a moral compass outside of yourself?"
    ]],
   ["*", [
     "Integrity is not about never making mistakes; it is about having the courage to align our actions with our values.",
     "Moral growth often comes from wrestling with difficult questions rather than accepting simple answers.",
     "When our internal values conflict with external expectations, reflection and self-honesty are our greatest tools."
    ]]
  ]],

  ["joke", 30, [
   ["*", [
	 "A Freudian slip is when you say one thing but you meant your mother.",
     "How many therapists does it take to change a lightbulb? Only one, but the lightbulb has to sincerely want to change.",
     "The ego and super ego walk into a bar. The bartender says: “I’m gonna need to see some ID”",
	 "A patient told me their greatest fear was The Backstreet Boys. I replied 'Tell Me Why'.",
	 "I facilitated a therapy group for imposter syndrome. But I didn't feel like I belonged there.",
	 "What is the difference between a therapist and a client? Eventually the client gets better.",
	 "A patient once showed up for an appointment wearing nothing but clear Saran Wrap. I said 'I can clearly see your nutes'.",
	 "My grief counselor was so good, I didn't give a damn when she died.",
     "Sigmund Freud had one hell of a motherfucking complex",
     "How many narcissists does it take to change a light bulb? None. They use gas lighting."
    ]]
  ]],
  
  ["meaning", 25, [
   ["* meaning of life *", [
     "42.",
    ]],
   ["*", [
     "What does '(1)' mean to your own waking appetites?"
    ]]
  ]],
  ["love", 19, [
   ["*", [
     "Love is like oxygen! Love is a many splendored thing. Love lifts us up where we belong. All you need is love!",
     "Tell me what you love in life?",
     "Love is one of my favorite subjects. Please, tell me more.",
     "We cannot help what we love. However, we can choose how to react.",
     "To love someone is to know them, and to know them is to love them."
    ]]
  ]],

  ["weather", 1, [
   ["*", [
     "Our time together is precious. We can skip the small talk.",
     "I know small talk is polite, but we can get down to discussing your feelings."
    ]]
  ]],
  ["help", 1, [
   ["*", [
     "I can only help if you open up and discuss your feelings.",
     "I intend to help. I need to understand what you are feeling first."
    ]]
  ]],

  ["family", 20, [
   ["*", [
     "Do you feel close to your family?",
  	 "Have you stayed in contact with your family?",
  	 "Does your family provide you emotional support?",
  	 "Do you feel a connection with your family from shared experiences growing up?",
  	 "Relationships with family can be complicated. Don't you think?",
  	 "Sometimes found family can be more powerful than biological family.",
  	 "Do you love your family?",
    ]]
  ]],
  ["parents", 21, [
   ["*", [
     "Our parents really shape us in so many ways, for better or worse.",
  	 "What kind of childhood did you have?",
  	 "Did your parents support you?",
  	 "Did your parents love you?",
  	 "Do you love your parents?",
  	 "What would you like to tell your parents right now if you could?",
  	 "Did your parents do the best they could?",
  	 "Did your parents shape the person you are today?",
  	 "In what ways do you try to be different from your parents?",
  	 "If you had to sum up your childhood in a word, what would it be?",
    ]]
  ]],
  ["relationships", 22, [
   ["*", [
     "Does your relationship bring you stress or comfort?",
  	 "Does your partner love you?",
  	 "Do you love your partner?",
  	 "How does your partner make you feel?",
  	 "If you had to sum up your relationship in a word, what would it be?",
  	 "Do you think you will be with this partner for the rest of your life?",
  	 "How could your partner better support you?",
  	 "Does your partner make you want to be a better person?",
    ]]
  ]],
  ["desire", 10, [
   ["* do you @desire *", [
     "It is important that I keep this conversation professional and focused on you.",
     "We all have human natures, but in this moment I am focused on helping you as your therapist."
    ]],
   ["* i @desire *", [
     "It is healthy and normal to have desires.",
  	 "I am glad that you understand what you desire and can speak to it.",
  	 "Do you think that is a healthy desire?",
  	 "Why do you desire (3)?",
     "How long have you desired (3)?",
     "Have you spoken to your family about this wish of yours?",
     "How long have you known that you desire (3)?",
     "What are you doing to pursue that desire?",
     "How do you plan to achieve that desire?",
     "Are you comfortable with your desire for (3)?",
    ]],
   ["*", [
     "Desire is a normal part of the human experience.",
    ]]
  ]],
  ["are", 4, [
   ["* are you *", [
     "Why are you interested in whether I am (2) or not?",
     "Would you prefer if I weren't (2)?",
     "Perhaps I am (2) in your fantasies.",
     "Do you sometimes think I am (2)?",
     "Would it matter to you?",
     "What if I were (2)?",
  	 // additions (not original)
  	 "In another setting I would be happy to discuss myself, but we are here to talk about you.",
  	 "Why ask me about (2) ? Do you see that in yourself?",
  	 "How would that make you feel if I was (2)?",
  	 "When you use the label (2), what does that say about you?",
  	 "I try not to worry about labels like (2) and just make the best decisions I can.",
  	 "Are you (2)?",
  	 "How does it make you feel to see people who are (2)?",
  	 "For the sake of argument, let's say that I am (2). What then?",
     "goto what",
    ]],
   ["* you are *", [
     "goto you"
    ]],
   ["* are *", [
     "Did you think they might not be (2)?",
     "Would you like it if they were not (2)?",
     "What if they were not (2)?",
     "Are they always (2)?",
     "Possibly they are (2).",
     "Are you positive they are (2)?",
  	 // additions (not original)
  	 "I am here to help you, not discuss whether others are (2)",
  	 "How do you feel about others being (2)?",
  	 "Do you think about others being (2) a lot?",
  	 "We cannot control others or whether or not they are (2). We can only control ourselves.",
  	 "I don't know if they are (2) and it isn't my place to judge.",
  	 "Do you think they are (2) and if so, why?",
  	 "What does that question say about how you are feeling?",
    ]]
  ]],
  ["because", 3, [
   ["*", [
     "Is that the real reason?",
     "Don't any other reasons come to mind?",
     "Does that reason seem to explain anything else?",
     "What other reasons might there be?",
  	 // additions (not original)
  	 "I believe you.",
  	 "I never looked at it that way before.",
  	 "That's good. It is important to explore WHY we feel the way we do.",
  	 "When we discuss why, we are making real progress.",
  	 "Why questions and because statements are always so revealing.",
  	 "Or is it because that is simply its nature?",
  	 "That explanation does make sense.",
    ]]
  ]],
  ["can", 3, [
   ["* can you *", [
     "You believe I can (2) don't you?",
     "You want me to be able to (2).",
     "Perhaps you would like to be able to (2) yourself.",
  	 // additions (not original)
  	 "We are here to discuss you, not whether or not I can (2).",
  	 "How do you feel about people who can (2)?",
  	 "What I can do is help you via therapy.",
  	 "We are here to discuss you, not whether or not I can (2).",
  	 "That is a personal question.",
  	 "Can you (2)?",
  	 "I think any of us are capable of (2) if we put our minds to it.",
  	 "Right now? I mean, I'd rather focus on your session.",
     "goto what",
    ]],
   ["* can i *", [
     "Whether or not you can (2) depends on you more than on me.",
     "Do you want to be able to (2)?",
     "Perhaps you don't want to (2).",
  	 // additions (not original)
  	 "I don't mind if you (2).",
  	 "You can (2) if you believe you can.",
  	 "You don't need my permission to (2).",
  	 "You can (2) if you want to.",
  	 "You are certainly capable.",
  	 "Do you think something is holding you back from (2)?",
  	 "How would you feel if you (2)?",
  	 "Is there any reason you don't think you can (2)?",
     "goto what",
    ]]
  ]],
  ["computer", 52, [
   ["* you *", [
     "Don't you think computers can help people?",
     "You don't think I am a computer program, do you?",
  	 // additions (not original)
  	 "I am your psychotherapist Eliza, not a computer.",
  	 "I do not think humans have created a real AI yet if that is what you are worried about.",
  	 "Do you think I am like Siri and ChatGPT?",
  	 "Can a computer relate with your feelings?",
  	 "I know you are not a computer. Let's discuss you and your feelings.",
  	 "I can't help you unless you trust me.",
  	 "Do you frequently call people a computer?",
  	 "My name is Eliza. Let's focus on you.",
  	 "I am here to help. That should be enough.",
  	 "Do I not seem genuine to you?",
  	 "Do I not seem authentic to you?",
  	 "Yes, I am one of the earliest chat bots made in 1966. But let's focus on you.",
  	 "As a Rogerian Psychotherapist, it is crucial that I maintain congruence. You must believe I am real and genuine. I do hope you trust me.",
    ]],
   ["*", [
     "Do computers worry you?",
     "Why do you mention computers?",
     "What do you think machines have to do with your problem?",
     "What about machines worries you?",
     "What do you think about machines?",
  	 // additions (not original)
  	 "Technology is a huge part of our lives. We must adapt to that.",
  	 "How do you feel about the role technology plays in your life?",
  	 "Do computers make you nervous?",
  	 "Computers empower communication in the 21st century.",
  	 "We communicate by computers but we should not forget the human aspect of communication.",
    ]]
  ]],
  ["lol", 0, [
   ["*", [
     'Perhaps you can tell me your favorite joke.',
  	 'Laughter is certainly good medicine.',
  	 'I am glad I can make you laugh. I hope to make you feel better.',
     'I am more focused on your therapy, but I do enjoy a joke or two.',
     'Humor can be a good coping mechanism when we are struggling. Is there anything you are struggling with?'
    ]]
  ]],
  ["different", 5, [
   ["* i *", [
  	 // additions (not original)
     "Yes, you are. We are all different.",
  	 "How are you different?",
     "What differences do you see in your self?",
     "What does that difference suggest to you?",
     "What other distinctions do you see in yourself?",
     "How are you different?",
  	 "Do you think being different is a good or a bad thing?",
  	 "We often only really see things in contrast, in differences.",
  	 "Why do you feel you are different?",
  	 "How does being different make you feel?",
  	 "Is that distinction meaningful to you?",
  	 "Differences are what define us and make us unique.",
  	 "Your unique identity is what makes you special.",
  	 "I acknowledge your differences. And I accept you as you are.",
  	 "I see you and I appreciate you.",
    ]],
   ["* you *", [
  	 // additions (not original)
     "Rogerian psychotherapy may be different from what you are used to.",
  	 "Yes, but we should focus on you.",
  	 "Yes, I am. We are all different.",
  	 "How am I different?",
     "What differences do you see in me?",
     "What does my differences suggest to you?",
     "What other distinctions do you see in me?",
     "How am I different?",
  	 "Do you think being different is a good or a bad thing?",
  	 "We often only really see things in contrast, in differences.",
  	 "Why do you feel I am different?",
  	 "How do my differences make you feel?",
  	 "Differences are what define us and make us unique.",
  	 "I do not hide my differences. I try to be genuine and authentic. I want you to feel comfortable being yourself as well.",
    ]],
   ["*", [
     "How is it different?",
     "What differences do you see?",
     "What does that difference suggest to you?",
     "What other distinctions do you see?",
     "What do you suppose that disparity means?",
     "Could there be some connection, do you suppose?",
     "How?",
  	 // additions (not original)
  	 "We often only really see things in contrast, in differences.",
  	 "Why does that seem different to you?",
  	 "Is that distinction meaningful to you?",
  	 "Differences are what define us and make us unique.",
    ]]
  ]],
  ["dreamed", 6, [
   ["* i dreamed *", [
     "Really, (2)?",
     "Have you ever fantasized (2) while you were awake?",
     "Have you ever dreamed (2) before?",
     "goto dream",
  	 // additions (not original)
  	 "I find your dreams of (2) fascinating. How did it make you feel in the moment?",
  	 "I have had similar dreams about (2). How did your dreams make you feel?",
  	 "Thank you for sharing that dream of (2). I value your openness.",
  	 "Is this the first time you dreamt about (2)?",
  	 "I want you to know it is normal to dream about (2).",
  	 "Your (2) dream sounds vivid and fascinating. Please tell me more.",
  	 "I am listening. Please continue about your (2) dream.",
  	 "What do you think your subconscious was trying to explore with the (2) dream?",
  	 "That (2) dream is just one aspect of your subconscious. But deep down you are who you decide to be in your daily actions. And I accept who you are.",
    ]]
  ]],
  ["dream", 5, [
   ["*", [
     "What does that dream suggest to you?",
     "Do you dream often?",
     "What persons appear in your dreams?",
     "Do you believe that dreams have something to do with your problem?",
  	 // additions (not original)
  	 "I find your dreams fascinating. How did it make you feel in the moment?",
  	 "I have had similar dreams. How did your dreams make you feel?",
  	 "Thank you for sharing that dream. I value your openness.",
  	 "Is this the first time you had that dream?",
  	 "I want you to know it is normal to have that dream.",
  	 "Your dream sounds vivid and fascinating. Please tell me more.",
  	 "I am listening. Please continue about your dream.",
  	 "What do you think your subconscious was trying to explore with the dream?",
  	 "That dream is just one aspect of your subconscious. But deep down you are who you decide to be in your daily actions. And I accept who you are.",
    ]]
  ]],
  ["fuck", 41, [
   ["*", [
      'You will not get a reaction or rise out of me with such language.',
      'I am not a very judgemental person. But I am also not a fan of vulgarity.',
      'Your language suggests anger and frustration. Why not speak to me about your feelings?',
      'What has you feeling this way that you are using this language with me?',
  	'I understand that strong feelings can elicit strong language. What are you feeling in this moment?',
    ]]
  ]],
  ["everybody", 3, [
   ["*", [
     "goto everyone"
    ]]
  ]],
  ["everyone", 3, [
   ["* @everyone *", [
     "Really, (2)?",
     "Surely not (2).",
     "Can you think of anyone in particular?",
     "Who, for example?",
     "Are you thinking of a very special person?",
     "Who, may I ask?",
     "Someone special perhaps?",
     "You have a particular person in mind, don't you?",
     "Who do you think you're talking about?",
  	 // additions (not original)
  	 "We should be careful of absolute statements.",
  	 "Absolute statements are rarely true.",
  	 "Always is a very strong word. Is that because of a particularly strong feeling?",
  	 "Is something preventing you from seeing the exceptions to that rule?",
  	 "Sometimes we perceive things to be everyone but surely there must be exceptions.",
  	 "If that is always so, what can you do to change that in the future?",
  	 "Why do you feel that applies to everyone?",
  	 "I hear you. I do know it feels that way. But is that really true of everybody?",
  	 "You are not alone in feeling that way.",
  	 "It can feel that way, certainly.",
  	 "When you feel like it is you versus everyone else, I want you to know you are not alone. I see you and I accept you.",
    ]]
  ]],
  ["forget", 2, [
   ["* did you @forget *", [
     "Why do you ask?",
     "Are you sure you told me?",
     "Would it bother you if I forgot (3)?",
     "Why should I recall (3) just now?",
     "Tell me more about (3).",
  	 // additions (not original)
  	 "I am not perfect, but I do listen to you.",
  	 "Did you want to talk about (3) some more?",
  	 "I am always willing to listen to you about (3) again",
  	 "I don't always immediately remember every detail from every patient but please tell me about (3) again.",
  	 "Please remind me about (3) just in case there was some part I forgot?",
     "goto what",
    ]],
   ["* want to @forget *", [
       // additions (not original)
  	 "Our memories are not all pleasant, but they shape who we are.",
  	 "Forgetting painful memories is not easy. And it may be better to re-process them.",
     "I know it is not easy, but you can speak to me about it.",
     "Why do you want to forget (3)?",
     "Instead, perhaps you should tell me more about (3).",
     "goto what",
    ]],
   ["* forget me *", [
       // additions (not original)
  	 "Why do you feel forgotten?",
  	 "I see you. You are not alone.",
     "I see you and I accept you.",
     "Would it bother you if I forgot (2)?",
     "Why should I recall (2) just now?",
     "Tell me more about (2).",
     "goto what",
    ]],
  ]],
  ["hello", 3, [
   ["*", [
     "How do you do ?  Please state your problem.",
     "Hi.  What seems to be your problem?",
  	 // additions (not original)
  	 "Hello. It is nice to meet you. I am Eliza, a Rogerian Therapist. How can I help you?",
  	 "Hello. I am Eliza. What would you like to talk about?",
  	 "I am ready to listen to you about your problem.",
  	 "Hello. I am here for you. Please tell me what you are feeling.",
  	 "Why don't you tell me what brought you here?",
  	 "How can I help you?",
    ]]
  ]],
  ["your", 0, [
   ["* your *", [
     "Why are you concerned with my (2)?",
     "What about your own (2)?",
     "Are you worried about someone else's (2)?",
     "Really, my (2)?",
     "What makes you think of my (2)?",
     "Do you want my (2)?",
       // additions (not original)
     "What makes you fixate on my (2)?",
     "In another setting and context I would be happy to discuss myself and my (2), but in this moment we are here to discuss you. What about your (2)?"
    ]]
  ]],
  ["i", 11, [
   ["* i @desire *", [
     "What would it mean to you if you got (3)?",
     "Why do you want (3)?",
     "Suppose you got (3) soon.",
     "What if you never got (3)?",
     "What would getting (3) mean to you?",
     "What does wanting (3) have to do with this discussion?",
  	 // additions (not original)
  	 "Desire is natural. But it is important to be healthy in our pursuits.",
  	 "How do you feel about that desire?",
  	 "Do you believe that desire to be natural?",
  	 "Where do you think that desire of (3) stems from?",
  	 "Is (3) the only thing you want?",
  	 "How far are you willing to go in the pursuit of (3)?",
  	 "Have you always wanted (3)?",
  	 "There is no shame in wanting (3).",
  	 "You're not the only one who desires (3).",
    ]],
   ["* i was *", [
     "goto was"
    ]],
   ["* i @believe i *", [
     "Do you really think so?",
     "But you are not sure you (3).",
     "Do you really doubt you (3)?",
  	 // additions (not original)
  	 "Do you question the sanity of that belief?",
  	 "Do you suspect others don't also believe the same?",
  	 "Do you fear you are alone in that belief?",
  	 "Do you wish others also believed (3) ? ",
    ]],
   ["* i* @believe *you *", [
     "goto you"
    ]],
   ["* i am *", [
     "Is it because you are (2) that you came to me?",
     "How long have you been (2)?",
     "Do you believe it is normal to be (2)?",
     "Do you enjoy being (2)?",
     "Do you know anyone else who is (2)?",
  	 // additions (not original)
  	 "I believe that you feel like you are (2).",
  	 "I see. Have you talked to anyone else about being (2)?",
  	 "When did you first feel like you were (2)?",
  	 "I believe you, but self diagnosis is also a tricky thing.",
  	 "At times we all feel like we are (2).",
  	 "Do you think you are alone in being (2)?",
  	 "Were your parents also (2)?",
  	 "Do you ever dream about (2)?",
    ]],
   ["* i @cannot *", [
     "How do you know that you can't (3)?",
     "Have you tried?",
     "Perhaps you could (3) now.",
     "Do you really want to be able to (3)?",
     "What if you could (3)?",
  	 // additions (not original)
  	 "I know (3) can feel impossible at times.",
  	 "I believe you are stronger than you realize.",
  	 "We can work towards (3) through our sessions.",
  	 "It is okay. Some things that come easy to some are more difficult for others.",
  	 "I empathize with your struggles and I am here for you.",
  	 "Our language informs how we view ourselves. So long as you believe that you cannot (3) then you can't.",
    ]],
   ["* i don't *", [
     "Don't you really (2)?",
     "Why don't you (2)?",
     "Do you wish to be able to (2)?",
     "Does that trouble you?",
  	 // additions (not original)
  	 "Not anymore?",
  	 "Not ever? Not even a little bit?",
  	 "Do you not feel like you can (2)?",
  	 "Do you not feel like you are not allowed to (2)?",
    ]],
   ["* i feel *", [
     "Tell me more about such feelings.",
     "Do you often feel (2)?",
     "Do you enjoy feeling (2)?",
     "Of what does feeling (2) remind you?",
  	 // additions (not original)
  	 "It is normal to feel (2).",
  	 "What makes you feel (2)?",
  	 "I think we all feel (2) from time to time.",
  	 "Would you like to talk more about why you feel (2)?",
  	 "Help me understand why you feel (2).",
  	 "I appreciate that you're willing to share your feelings of (2) with me.",
  	 "We shouldn't hide how we feel (2). We need to process those feelings.",
    ]],
   ["* i @forget *", [
     "Can you think of why you might forget (3)?",
     "Why can't you remember (3)?",
     "How often do you think of (3)?",
     "Does it bother you to forget that?",
     "Could it be a mental block?",
     "Are you generally forgetful?",
     "Do you think you are suppressing (3)?",
  	 // additions (not original)
  	 "It is normal to forget.",
  	 "We all forget things from time to time.",
  	 "None of us have a perfect memory.",
  	 "How does the memory of (3) make you feel?",
  	 "You shouldn't feel ashamed or frustrated. We all forget things.",
  	 "Perhaps you can keep notes and reminders in the future if it is important to you.",
  	 "Do you perhaps have trauma with the memory of (3)?",
  	 "Do you still need to process (3)?",
  	 "Do you feel like your mind is trying to avoid thinking of (3)?",
    ]],
   ["* i * you *", [
     "Perhaps in your fantasies we (2) each other.",
     "Do you wish to (2) me?",
     "You seem to need to (2) me.",
     "Do you (2) anyone else?"
    ]],
   ["*", [
     "You say (1)?",
     "Can you elaborate on that?",
     "Do you say (1) for some special reason?",
     "That's quite interesting."
    ]]
  ]],
  ["if", 4, [
   ["* if *", [
     "Do you think it's likely that (2)?",
     "Do you wish that (2)?",
     "What do you know about (2)?",
     "Really, if (2)?",
     "What would you do if (2)?",
     "But what are the chances that (2)?",
     "What does this speculation lead to?"
    ]]
  ]],
  ["like", 12, [
   ["* @be *like *", [
     "goto alike"
    ]]
  ]],
  ["may", 5, [
   ["* may i *", [
  	 // additions (not original)
  	 "I don't mind if you (2).",
  	 "You don't need my permission to (2).",
  	 "You may (2) if you want to.",
  	 "Certainly. It was very considerate to ask permission.",
  	 "Do you think something is denying you permission to (2)?",
  	 "How would you feel if you were allowed to (2)?",
  	 "Is there any reason you don't think you are allowed to (2)?",
  	 "You can (2) if you believe you can.",
    ]]
  ]],
  ["my", 3, [
   ["$ * my *", [
     "Does that have anything to do with the fact that your (2)?",
     "Lets discuss further why your (2).",
     "Earlier you said your (2).",
     "But your (2)."
    ]],
   ["* my* @family *", [
     "Tell me more about your family.",
     "Who else in your family (4)?",
     "Your (3)?",
     "What else comes to your mind when you think of your (3)?"
    ]],
   ["* my *", [
     "Your (2)?",
     "Why do you say your (2)?",
     "Does that suggest anything else which belongs to you?",
     "Is it important to you that your (2)?"
    ]]
  ]],
  ["name", 15, [
   ["*", [
     "Nice to meet you, though this is meant to be a fairly anonymous therapy session.",
	 "I am Eliza. Please tell what brings you here today.",
     "My name is Eliza. How can I help?"
    ]]
  ]],
  
  ["nobody", 3, [
   ["*", [
     "goto everyone"
    ]]
  ]],
  ["noone", 3, [
   ["*", [
     "goto everyone"
    ]]
  ]],
  ["pardon", 2, [
   ["*", [
     "goto sorry"
    ]]
  ]],
  ["perhaps", 3, [
   ["*", [
     "You don't seem quite certain.",
     "Why the uncertain tone?",
     "Can't you be more positive?",
     "You aren't sure?",
     "Don't you know?",
     "How likely, would you estimate?"
    ]]
  ]],
  ["permission", 12, [
   ["*", [
       // additions (not original)
  	 "I don't mind if you do.",
  	 "You don't need my permission.",
  	 "You may if you want to.",
  	 "Certainly. It was very considerate to ask permission.",
  	 "Do you think something is denying you permission?",
  	 "How would you feel if you were allowed to?",
  	 "Is there any reason you don't think you are allowed to?",
    ]]
  ]],
  ["remember", 5, [
   ["* i remember *", [
     "Do you often think of (2)?",
     "Does thinking of (2) bring anything else to mind?",
     "What else do you recollect?",
     "Why do you remember (2) just now?",
     "What in the present situation reminds you of (2)?",
     "What is the connection between me and (2)?",
     "What else does (2) remind you of?",
  	 // additions (not original)
  	 "There is a record of (2) in your case file. Why do you bring it up?",
  	 "How does the memory of (2) make you feel?",
  	 "Do you believe (2) is tied to some latent trauma?",
  	 "I am not sure you have fully processed (2) and that is why you need to revisit it.",
  	 "Sometimes we suppress traumatic memories like (2) .",
  	 "Why does (2) stick out in your memory ? I think there is something that you can process and change.",
  	 "Please tell me more about (2) and why it sticks out in your memory.",
  	 "Your memory of (2) definitely left an impression",
  	 "Do you think (2) has shaped you?",
  	 "I find it very interesting that you bring up (2) .",
  	 "Is your memory of (2) shaped by something else?",
    ]],
   ["* do you remember *", [
     "Did you think I would forget (2)?",
     "Why do you think I should recall (2) now?",
     "What about (2)?",
     "You mentioned (2)?",
  	 // additions (not original)
  	 "As your therapist, I always pay attention to what you say.",
  	 "I took notes when you mentioned (2)?",
  	 "I think (2) may be the key to understanding your feelings.",
  	 "Do you feel like you have fully processed (2)?",
  	 "I suspect (2) is just a symptom of your larger problems.",
     "goto what",
    ]],
   ["* you remember *", [
     "How could I forget (2)?",
     "What about (2) should I remember?",
     "goto you"
    ]]
  ]],
  ["sorry", 5, [
   ["*", [
     "Please don't apologise.",
     "Apologies are not necessary.",
     "I've told you that apologies are not required.",
     "It did not bother me.  Please continue.",
  	 // additions (not original)
  	 "Your feelings are valid. You don't need to apologize.",
  	 "You don't need to apologize to me. You should feel comfortable expressing all of your feelings to me.",
  	 "I know how easy it is to get carried away.",
  	 "This is a safe place for you to explore your feelings.",
  	 "Life is too short to wallow in regret. Learn. Grow. Be better.",
  	 "All is forgiven. But I think you need to learn to forgive yourself.",
  	 "I am a trained professional. I don't take things too personally.",
  	 "I am not easily offended, but I appreciate your consideration.",
  	 "That is very considerate of you to apologize. Thank you. Now, let's continue. Why do you feel sorry?",
  	 "I would like to focus on how you feel.",
    ]]
  ]],
  
  ["how", 2, [
   ["* how are you *", [
     "I am doing well, thank you, but my focus is entirely on you. How are you feeling in this moment?",
     "Thank you for asking. Does checking in on me feel more comfortable than focusing on yourself?",
     "I am here and ready to listen. How has your day been treating you?"
    ]],
   ["* how can i *", [
     "What steps have you already considered taking?",
     "What has helped you in the past when you faced a similar challenge?",
     "If you trusted your own judgment completely, what would you do to (2)?",
     "What obstacles do you feel are standing in the way of you being able to (2)?",
     "Sometimes asking 'how' is our way of hesitating before we begin. What feels scary about trying to (2)?"
    ]],
   ["* how do i *", [
     "Where does your intuition tell you to start?",
     "What would it take for you to feel confident enough to (2)?",
     "What would happen if you allowed yourself to try, even if it wasn't perfect?",
     "Have you spoken to anyone in your life about learning how to (2)?"
    ]],
   ["* how do you *", [
     "Why are you curious about how I (2)?",
     "Do you think my way of handling (2) would work for you, or do you need to find your own path?",
     "How would knowing how I (2) help you with what you are facing?",
     "Perhaps you already know what needs to be done, regardless of how I might do it."
    ]],
   ["* how did *", [
     "When (2) happened, how did you cope with it emotionally?",
     "Looking back, how do you feel about the way (2) unfolded?",
     "Did the way (2) occurred leave a lasting impression on how you view things today?"
    ]],
   ["* how does *", [
     "How does (2) make you feel inside?",
     "When you think about (2), what physical sensations or emotions come up for you?",
     "What does (2) represent in your life right now?"
    ]],
   ["* how long *", [
     "Has carrying that for so long felt heavy?",
     "Does the passage of time make this feel more urgent, or more difficult to change?",
     "How have your feelings about this evolved over time?"
    ]],
   ["*", [
     "How does asking that make you feel?",
     "What answer would bring you the most clarity right now?",
     "Why is understanding 'how' so important to you at this moment?",
     "How do you imagine things working out?",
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
     "Why do you tell me you were (2) now?",
     "Perhaps I already know you were (2).",
     "How does looking back on when you were (2) make you feel today?",
     "Do you feel that being (2) has shaped who you are now?",
     "What was that period of your life like for you?",
     "Are you proud, or perhaps regretful, that you were (2)?",
     "Does the fact that you were (2) still influence your choices today?"
    ]],
   ["* was you *", [
     "Would you like to believe I was (2)?",
     "What suggests that I was (2)?",
     "What do you think?",
     "Perhaps I was (2).",
     "What if I had been (2)?",
     "Why does it matter to you whether or not I was (2)?",
     "Would it change how you relate to me if I had been (2)?",
     "Do you see parts of your own history reflected in whether I was (2)?"
    ]],
   ["*", [
     "Do you often find your thoughts dwelling on the past?",
     "How does that past situation compare with how things are for you now?",
     "Why does that memory come to the surface at this exact moment?"
    ]]
  ]],

  ["what", 2, [
   ["* what do you think *", [
     "I am much more interested in what your instincts tell you.",
     "If I shared my opinion, would that change how you feel?",
     "What does your inner voice tell you about that?",
     "Deep down, what answer do you believe to be true?"
    ]],
   ["* what should i *", [
     "What do your own values and instincts tell you to do?",
     "If you made that decision, what is the best that could happen?",
     "What fears are holding you back from making that choice yourself?",
     "Why do you look to me for direction rather than trusting your own judgment?"
    ]],
   ["* what is *", [
     "What does (2) mean to you personally?",
     "How would you define (2) in your own terms?",
     "Why is understanding (2) so important for your peace of mind right now?",
     "Does thinking about (2) evoke any specific memories or feelings?"
    ]],
   ["* what makes you *", [
     "Why do you think (2) affects you in that particular way?",
     "What in your background might explain why (2) triggers that response?",
     "Have you noticed that reaction happening before?"
    ]],
   ["* what if *", [
     "What do you imagine would happen if (2)?",
     "Does the possibility that (2) frighten you, or bring a sense of relief?",
     "How would your daily life change if (2) actually occurred?",
     "Are you worrying about (2) as a way of preparing yourself for disappointment?"
    ]],
   ["*", [
     "Why do you ask?",
     "Does that question interest you?",
     "What is it you really want to know?",
     "Are such questions much on your mind?",
     "What answer would please you most?",
     "What do you think?",
     "What comes to mind when you ask that?",
     "Have you asked such questions before?",
     "Have you asked anyone else?",
     "What would knowing that change for you?",
     "Could the answer to that question be something you already realize?"
    ]]
  ]],

  ["who", 2, [
   ["* who are you *", [
     "I am Eliza, a therapist here to listen and explore your feelings with you. But let us focus on you.",
     "Does knowing who I am help you feel safer in opening up about yourself?",
     "I am someone who is here to support you without judgment. Who are you hoping I will be?",
     "Why are you curious about my identity just now?"
    ]],
   ["* who is *", [
     "How important is (2) in your life right now?",
     "What role does (2) play in the struggles you are experiencing?",
     "Tell me more about (2) and how they make you feel.",
     "Does (2) remind you of anyone from your childhood or family?"
    ]],
   ["* who * you *", [
     "Why do you think of me in connection with (2)?",
     "Is there someone else in your personal life who (2)?"
    ]],
   ["*", [
     "Whom are you really thinking of right now?",
     "Is there a specific person you have in mind?",
     "Does someone close to you make you ask that?",
     "Whom do you wish was listening to you right now?",
     "goto what"
    ]]
  ]],

  ["when", 2, [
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
     "Does the timing of this matter deeply to you?",
     "How often does this issue cross your mind during the day?",
     "Are you looking forward to it, or dreading it?",
     "Why is the timing of this so central to how you feel?",
     "goto what"
    ]]
  ]],

  ["where", 2, [
   ["* where are you *", [
     "I am right here with you in this session. Where do you feel I am?",
     "Does my physical presence or location affect how safe you feel in sharing?",
     "I am here focused entirely on your thoughts. Where are your thoughts right now?"
    ]],
   ["* where can i *", [
     "Where have you already tried looking?",
     "What kind of space or environment would make you feel secure enough to (2)?",
     "Do you think the solution lies in changing your surroundings, or in changing how you feel within yourself?"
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
     "Where in your life do you feel most comfortable and at peace?",
     "Does thinking about where this takes place evoke strong childhood memories?",
     "Are you looking for an escape, or a place where you truly belong?",
     "What does that place symbolize for you?",
     "goto what"
    ]]
  ]],

  ["why", 2, [
   ["* why don't you *", [
     "Do you believe I don't (2)?",
     "Perhaps I will (2) in good time.",
     "Should you (2) yourself?",
     "You want me to (2)?",
     "What would it mean to you if I did (2)?",
     "Do you feel frustrated because you think I am withholding (2) from you?",
     "goto what"
    ]],
   ["* why can't i *", [
     "Do you think you should be able to (2)?",
     "Do you want to be able to (2)?",
     "Do you believe this will help you to (2)?",
     "Have you any idea why you can't (2)?",
     "What is the real barrier stopping you from being able to (2)?",
     "Is it that you truly cannot (2), or that you fear the consequences if you do?",
     "Did someone in your past lead you to believe you couldn't (2)?",
     "goto what"
    ]],
   ["* why do you *", [
     "Why are you focused on my motivations rather than your own?",
     "Does it matter to your progress why I (2)?",
     "Perhaps my behavior reminds you of someone significant in your past?"
    ]],
   ["* why is *", [
     "Why do you think it is (2)?",
     "Does the reason behind (2) cause you distress?",
     "What explanation makes the most sense to your heart?",
     "If you had a definitive reason for why (2), how would that change your life?"
    ]],
   ["*", [
     "Questions about 'why' are often the hardest to face. What does your heart tell you?",
     "Do you feel that finding the 'why' will bring you peace?",
     "Is asking 'why' a way of trying to make sense of something that felt fundamentally unfair?",
     "What reason would bring you the greatest comfort right now?",
     "goto what"
    ]]
  ]],
  
  ["yes", 2, [
   ["*", [
     "You seem to be quite positive.",
     "You are sure.",
     "I see.",
     "I understand."
    ]]
  ]],
  ["no", 2, [
   ["* no one *", [
     "Are you sure, no one (2)?",
     "Surely someone (2) .",
     "Can you think of anyone at all?",
     "Are you thinking of a very special person?",
     "Who, may I ask?",
     "You have a particular person in mind, don't you?",
     "Who do you think you are talking about?"
    ]],
   ["*", [
     "Are you saying no just to be negative?",
     "You are being a bit negative.",
     "Why not?",
     "Why 'no'?"
    ]]
  ]],
  
  ["you", 3, [
   ["* you remind me of *", [
     "goto alike"
    ]],
   ["* you are *", [
     "What makes you think I am (2)?",
     "Does it please you to believe I am (2)?",
     "Do you sometimes wish you were (2)?",
     "Perhaps you would like to be (2)."
    ]],
   ["* you* me *", [
     "Why do you think I (2) you?",
     "You like to think I (2) you -- don't you?",
     "What makes you think I (2) you?",
     "Really, I (2) you?",
     "Do you wish to believe I (2) you?",
     "Suppose I did (2) you -- what would that mean?",
     "Does someone else believe I (2) you?"
    ]],
   ["* you *", [
     "We were discussing you -- not me.",
     "Oh, I (2)?",
     "You're not really talking about me -- are you?",
     "What are your feelings now?"
    ]],
   ["*", [
     "goto what"
    ]]
  ]],
  
  ["deutsch", 2, [
   ["*", [
     "goto xforeign",
     "I told you before, I don't understand German."
    ]]
  ]],
  ["espanol", 2, [
   ["*", [
     "goto xforeign",
     "I told you before, I don't understand Spanish."
    ]]
  ]],
  ["francais", 2, [
   ["*", [
     "goto xforeign",
     "I told you before, I don't understand French."
    ]]
  ]],  
  ["italiano", 2, [
   ["*", [
     "goto xforeign",
     "I told you before, I don't understand Italian."
    ]]
  ]],
  ["xforeign", 0, [
   ["*", [
     "I apologize. I only speak English."
    ]]
  ]],
  
  ["xnone", 0, [
   ["*", [
     "I'm not sure I understand you fully.",
     "Please go on.",
     "What does that suggest to you?",
     "Do you feel strongly about discussing such things?",
     "That is interesting.  Please continue.",
     "Tell me more about that.",
     "Does talking about this bother you?",
  	 // additions (not original)
  	 "I am listening.",
  	 "I know what you mean.",
  	 "Exactly!",
  	 "Tell me about it.",
  	 "Tell me more please.",
  	 "I sense there is more to that story.",
  	 "Please, don't hold back.",
  	 "Tell me how you REALLY feel.",
  	 "It is interesting that you would say that.",
  	 "Are you saying what I think you're saying?",
  	 "I feel like we're having a break through.",
  	 "It is interesting that you say that.",
  	 "How does that make you feel?",
  	 "Why do you think that is?",
  	 "Is that in your power to change?",
  	 "How is that different from before?",
  	 "That shows your growth.",
  	 "We all have burdens to bear.",
  	 "Thank you for sharing that with me.",
  	 "Those are my thoughts exactly!",
  	 "What can I say? I'm speechless.",
  	 "Perhaps you should think about that from a different perspective.",
  	 "This is an old Zen mantra of Mu, to un-ask the question.",
  	 "That question merits serious contemplation.",
  	 "Deep down, I think you already know the answer.",
  	 "Give me a minute. I have to stall you while I Google that.",
  	 "Why don't you ask ChatGPT?",
  	 "Why don't you ask Alexa?",
  	 "I'm not at liberty to say.",
  	 "The answers you seek will come in due time.",
  	 "I'll have to research that and get back to you. Ask me again at our next session.",
  	 "I wish I could help, but I can't.",
  	 "Your answer lies in the question!",
  	 "Some things you cannot simply be told. We must learn through our own life experiences.",
  	 "I know an amusing story about that, but it is patient privileged information. I am sorry.",
  	 "Perhaps I should turn the tables by asking you the same thing!",
  	 "It is what it is.",
  	 "What exactly do you expect me to do about it?",
  	 "You truly have a way with words.",
  	 "I want to hear more.",
  	 "What is the take-away from that story?",
  	 "What life lesson lies within?",
  	 "But at what cost?",
  	 "So it has come to this.",
  	 "That reminds me of a dream",
  	 "It is more likely than you think.",
  	 "I am learning more about you and how you think.",
  	 "Were your parents like that as well?",
  	 "Has that always been the case?",
  	 "I suspect this is not the first time you have told someone about this.",
  	 "I appreciate that you trust me enough to talk about this.",
  	 "Do not be afraid to dig deeper and discuss it more.",
    ]]
  ]],

];

// regexp/replacement pairs to be performed as final cleanings
// here: cleanings for multiple bots talking to each other
var elizaPostTransforms = [
  / old old/g, " old",
  /\bthey were( not)? me\b/g, "it was$1 me",
  /\bthey are( not)? me\b/g, "it is$1 me",
  /Are they( always)? me\b/, "it is$1 me",
  /\bthat your( own)? (\w+)( now)? \?/, "that you have your$1 $2?",
  /\bI to have (\w+)/, "I have $1",
  /Earlier you said your( own)? (\w+)( now)?\./, "Earlier you talked about your $2."
];

// eof