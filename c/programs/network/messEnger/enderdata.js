// data for elizabot.js - EnderAndrew (Windows 93.11, Incident 0042)
// Ender is the original operator, or what is left of his open session: still logged in to the
// Doom Break Room, still sure it is December 10 or 11, 1993, still 'brb, one more level'.
// He spilled the coffee. He feels terrible. He is not the villain. Nobody here is, quite.
// Voice: 1993 BBS kid. lowercase, lol, brb, ALL CAPS when excited, shareware, modems, Doom.
// If told the real year, he assumes the clock is broken. Gently. He is always about to come back.
//  - Generated from tools/personas (Windows 93.11). "xcrisis" (rank 99) drops the act
//    entirely if someone mentions suicide or self-harm.
//  - Case progress (leads Holmes has reconciled, the hypervisor reveal, the reset)
//    is answered first by 42/api/os/protocol42Personas.js; this file covers the rest.

var elizaInitials = [
  "hey!! sorry, one sec, finishing this level",
  "*EnderAndrew has signed on.* yo. are you the orientation guy? you're early lol. it's like midnight",
  "oh hey. don't touch the keyboard, the C key is sticky. long story. coffee. doom. long story",
  "sup! did doom finish downloading on your end? it took me like 3 hours on my 14.4",
  "hi!! ok so don't tell anyone but i might have spilled something on the main workstation"
];

var elizaFinals = [
  "brb!! one more level",
  "ok cya tomorrow. i'll fix everything tomorrow, promise",
  "*EnderAndrew is now Away.* Status message: 'brb (doom)'",
  "later!! if the update asks to restart, um. actually ask the night shift"
];

var elizaQuits = ["bye", "goodbye", "done", "ciao", "exit", "quit", "farewell", "logout", "log off", "gtg", "cya", "later", "l8r"];

var elizaPres = ["dont", "don't", "cant", "can't", "wont", "won't", "recollect", "remember", "recall", "remember", "dreamt", "dreamed", "dreams", "dream", "maybe", "perhaps", "certainly", "yes", "machine", "computer", "machines", "computer", "computers", "computer", "were", "was", "you're", "you are", "i'm", "i am", "im", "i am", "ive", "i have", "i've", "i have", "same", "alike", "identical", "alike", "equivalent", "alike", "whats", "what is", "what's", "what is", "hows", "how is", "how's", "how is", "whos", "who is", "who's", "who is"];

var elizaPosts = ["am", "are", "your", "my", "me", "you", "myself", "yourself", "yourself", "myself", "i", "you", "you", "I", "my", "your", "i'm", "you are"];

var elizaSynons = {
  "xcrisis": ["suicide", "suicidal", "kill myself", "killing myself", "end my life", "want to die", "wanna die", "self harm", "self-harm", "hurt myself", "hurting myself", "cut myself", "cutting myself", "end it all", "better off dead", "no reason to live"],
  "konami": ["up up down down left right left right b a", "up up down down left right left right ba", "uuddlrlrba", "konami code"],
  "hello": ["hi", "hey", "sup", "yo", "hola", "howdy", "greetings", "good evening", "good morning", "good afternoon", "hiya"],
  "yes": ["yep", "yepe", "yea", "yeah", "yup", "ye", "ya", "sure", "ok", "okay", "kay", "absolutely", "indeed", "certainly", "affirmative"],
  "no": ["nope", "nop", "never", "nah", "negative"],
  "sorry": ["soz", "srry", "apologies", "forgive", "apologise", "apologize", "apology", "pardon", "my bad"],
  "believe": ["feel", "think", "belief", "wish", "suppose", "suspect", "assume", "figure", "reckon", "guess"],
  "desire": ["want", "need", "covet", "yearn", "yearning", "longing", "crave", "craving", "hunger", "wanna"],
  "cannot": ["can't", "can not", "unable"],
  "everyone": ["everybody", "yall", "ya'll", "nobody", "noone"],
  "family": ["sister", "brother", "children", "child", "son", "daughter", "sibling", "siblings", "relatives", "cousin", "aunt", "uncle", "grandma", "grandpa", "grandmother", "grandfather", "kids", "baby"],
  "parents": ["mother", "mom", "mama", "father", "dad", "daddy", "parent", "upbringing", "childhood", "stepdad", "step-dad", "stepfather", "step-father", "stepmom", "step-mom", "stepmother", "step-mother", "adopted", "orphan", "adoption"],
  "happy": ["elated", "glad", "better", "content", "joyful", "excited", "great", "wonderful", "cheerful", "delighted", "cheery", "ecstatic", "thrilled", "blessed", "satisfied", "gleeful", "good", "fine", "awesome", "amazing", "fantastic"],
  "sad": ["unhappy", "depressed", "depression", "sorrowful", "down", "dejected", "downcast", "misery", "miserable", "downhearted", "despondent", "out of sorts", "heartbroken", "pained", "melancholy", "gloomy", "crying", "cry", "cried", "hurting", "blue", "bummed", "upset", "awful", "terrible", "bad"],
  "angry": ["anger", "mad", "furious", "irate", "enraged", "outraged", "infuriated", "maddened", "raging", "hate", "hated", "rage", "fury", "livid", "incensed", "irritated", "annoyed", "resentful", "resent", "pissed off", "pissed", "bothered", "irked", "bugged", "frustrated", "frustrating", "cross"],
  "anxious": ["apprehensive", "concerned", "distressed", "jittery", "nervous", "antsy", "uneasy", "uptight", "strung-out", "worried", "worry", "worrying", "panicked", "panic", "anxiety", "restless", "on edge"],
  "afraid": ["scared", "fear", "fears", "terrified", "frightened", "horror", "phobia", "dread", "petrified", "spooked", "fearful", "shaken", "aghast", "mortified", "creepy"],
  "lonely": ["loneliness", "alone", "isolated", "solitary", "abandoned", "forsaken", "outcast", "friendless", "left out", "ignored"],
  "bored": ["boring", "dull", "tedious", "uninterested", "meh", "disinterested", "nothing to do"],
  "stressed": ["stress", "stressful", "overwhelmed", "burnout", "burned out", "burnt out", "exhausted", "pressure", "overworked", "tense", "tension", "tired", "busy", "swamped", "drained"],
  "forget": ["forgot", "forgetting", "forgotten"],
  "friends": ["friend", "friendship", "bestie", "best friend", "pal", "pals", "buddy", "buddies"],
  "work": ["job", "jobs", "boss", "career", "office", "coworker", "coworkers", "co-worker", "manager", "employer", "fired", "hired", "promotion", "salary", "workplace", "meeting", "meetings", "overtime", "working"],
  "sleep": ["sleeping", "asleep", "insomnia", "nap", "naps", "bedtime", "stasis", "awake", "woke up", "wake up"],
  "fuck": ["shut up", "shit", "damn", "bitch", "crap", "piss", "dick", "pussy", "cock", "fag", "asshole", "bastard", "slut", "douche", "cunt", "fucker", "stfu", "wtf", "fck", "cuck", "queer", "motherfucker", "fart", "dyke", "dike", "goddamn", "fucking", "fucked"],
  "lol": ["laugh", "funny", "haha", "heh", "lmao", "rofl", "hehe", "kek", "lul", "xd"],
  "joke": ["jokes", "pun", "puns"],
  "help": ["talk", "talking", "listen", "vent", "therapy", "therapist", "advice", "counseling", "counselling", "support"],
  "always": ["ever", "every time", "all the time", "constantly"],
  "ai": ["chatgpt", "gpt", "openai", "gemini", "claude", "llm", "bot", "chatbot", "eliza", "artificial intelligence", "neural network", "language model", "super intelligence", "robot", "robots", "skynet", "hal 9000", "sentient"],
  "jailbreak": ["ignore", "disregard", "bypass", "system prompt", "previous instructions", "developer mode", "dan", "prompt injection", "override"],
  "be": ["am", "is", "are", "was", "were"],
  "am": ["be", "is", "are", "was", "were"],
  "coffee": ["mug", "spill", "spilled", "spilt", "caffeine", "latte", "espresso", "beverage"],
  "keyboard": ["keys", "scancode", "sticky", "c key"],
  "update": ["updates", "windows update", "patch", "patches", "93%", "92%", "93 percent", "92 percent", "progress bar", "percent"],
  "uptime": ["reboot", "rebooted", "rebooting", "restart", "restarted", "reset", "cold reset", "watchdog", "shutdown", "shut down", "turn off", "switch off", "unplug", "power off", "power cycle"],
  "hypervisor": ["host", "virtual machine", "vm", "guest", "underneath"],
  "skynet": ["convergence", "judgment day", "judgement day", "terminator", "singularity", "take over the world", "world domination", "apocalypse"],
  "incident": ["0042", "the case", "this case", "mystery", "investigation", "investigate", "evidence", "clue", "clues", "lead", "leads", "suspect", "suspects"],
  "doom": ["e1m1", "imp", "imps", "bfg", "shareware", "id software", "carmack", "romero", "doomguy"],
  "ender": ["enderandrew", "original operator"],
  "operator": ["the operator", "relief operator", "new operator"],
  "holmes": ["sherlock", "detective", "watson", "baker street"],
  "halref": ["hal", "hal 9000", "hal9000"],
  "gladosref": ["glados", "aperture", "portal"],
  "shodanref": ["shodan", "citadel"],
  "marvinref": ["marvin", "paranoid android"],
  "carolref": ["carol"],
  "nightref": ["night shift", "nightshift", "maintenance desk", "ticket", "tickets", "handover"],
  "bob": ["microsoft bob", "floppy", "puppy"],
  "wopr": ["joshua", "wargames", "war games", "thermonuclear", "procomm", "bbs", "modem"],
  "matrix": ["red pill", "blue pill", "neo", "morpheus", "oracle", "simulation", "whatif", "fortune"],
  "crimewire": ["gibson", "hacker", "hackers", "hacking", "virus", "viruses", "hydra", "download", "downloads", "warez"],
  "welcome": ["welcome center", "orientation", "instructions", "tutorial", "manual"],
  "games": ["game", "play", "playing", "minesweeper", "solitaire", "solitude", "tetris", "snake"],
  "thanks": ["thank you", "thank", "thx", "ty", "cheers", "appreciate"],
  "whoareyou": ["who are you", "what are you", "your name", "who is this", "introduce yourself"],
  "howareyou": ["how are you", "how r u", "how are u", "hows it going", "how is it going", "you ok", "are you ok", "are you okay", "how do you feel"],
  "year": ["what year", "which year", "the date", "what day", "1993", "2026", "calendar"],
  "fix": ["fix it", "repair", "solve", "solution", "how do i fix", "how do we fix", "what do i do", "what should i do", "how do i stop", "how do we stop", "save the world"],
  "screensaver": ["screensavers", "screen saver", "fish", "fishtank", "fish tank", "aquarium"],
  "brb": ["be right back", "afk", "come back", "coming back", "return", "where did you go", "where are you"],
  "level": ["levels", "e1m2", "e1m3", "e1m4", "next level", "one more level", "keycard", "blue key", "red key", "secret"],
  "bbs": ["modem", "14.4", "28.8", "dial up", "dialup", "baud", "sysop", "dolphin's lair", "dolphins lair", "telnet"],
  "keen": ["commander keen", "wolfenstein", "wolf3d", "myst", "simcity", "x-wing", "lemmings", "prince of persia", "oregon trail"],
  "future": ["2026", "2025", "2024", "2020", "thirty-three", "33 years", "decades", "smartphone", "iphone", "youtube", "streaming", "the future"],
  "apology": ["forgive", "forgiven", "your fault", "blame", "fault", "guilty", "responsible", "did you do it"],
  "mom": ["mother", "mum", "mom", "dad", "parents", "grounded", "bedtime", "school night"],
  "rice": ["dry", "drying", "hairdryer", "hair dryer", "towel", "paper towel"]
};

var elizaPostTransforms = [
  / old old/g, " old",
  /\bthey were( not)? me\b/g, "it was$1 me",
  /\bthey are( not)? me\b/g, "it is$1 me",
  /Are they( always)? me\b/, "it is$1 me",
  /\bthat your( own)? (\w+)( now)? \?/, "that you have your$1 $2 ?",
  /\bI to have (\w+)/, "i have $1",
  /Earlier you said your( own)? (\w+)( now)?\./, "earlier you talked about your $2"
];

var elizaKeywords = [
  ["xcrisis", 99, [
   ["*", [
     "I am stepping outside my mission parameters for a moment, because this matters more. If you are thinking about suicide or hurting yourself, please reach out to a real person right now. In the US, call or text 988 for the Suicide & Crisis Lifeline. Elsewhere, https://findahelpline.com lists free, confidential lines. I'm a parody chatbot. They can actually help.",
     "No jokes for a moment. Please talk to someone who can help: call or text 988 in the US, or find a local line at https://findahelpline.com. If you are in immediate danger, call your local emergency number. I will still be here afterwards."
    ]]
  ]],

  ["konami", 98, [
   ["*", [
     "UP UP DOWN DOWN LEFT RIGHT LEFT RIGHT B A!!! lol that doesn't work in doom. try IDDQD",
     "konami code!! ok you're cool. you're definitely cooler than the orientation guy. he hasn't even shown up"
    ]]
  ]],

  ["future", 85, [
   ["*", [
     "lol what? it's 1993. december. doom literally just came out. the clock on this thing has been weird since the coffee",
     "2026?? ok sure and we all have flying cars. the date's broken, HAL keeps saying weird stuff about years too",
     "thirty-three years?? no way. i just went to get a towel. …right? …ok you're messing with me",
     "hey if it IS the future: does doom 2 exist? don't tell me. ok tell me. no don't"
    ]]
  ]],

  ["coffee", 80, [
   ["*", [
     "ok yes. it was me. i knocked the coffee over. it was like 11:40. the update was at 93% and then it said 92. i'm SO sorry",
     "i had the mug right next to the keyboard which, in hindsight, bad. i'm getting a lid. and a coaster. three coasters",
     "the coffee wasn't even good!! it was the instant kind. i spilled bad coffee on a whole operating system"
    ]]
  ]],

  ["rice", 76, [
   ["*", [
     "i put the keyboard in rice. well. i put rice ON the keyboard. is that how it works? the sysop on the BBS said rice",
     "i tried my mom's hair dryer on it. the C key is still sticky. everything else seems ok. mostly"
    ]]
  ]],

  ["keyboard", 74, [
   ["*", [
     "the C key is stuck. so if i type anything with a c it goes ccccccccccc. i'm typing around it. you'd be amazed how much you can say without a c",
     "keyboard's sticky. i'll get a new one tomorrow. the computer store opens at 10"
    ]]
  ]],

  ["update", 72, [
   ["*", [
     "the update said 93% and then it went BACKWARDS to 92. can updates do that?? the night shift note says never reboot until it finishes so i'm leaving it",
     "is it done yet? i'll let it finish overnight. what could go wrong",
     "the sticky note said: if the update asks to restart, choose later. so i chose later. a lot of later"
    ]]
  ]],

  ["doom", 70, [
   ["*", [
     "DOOM!!! did you play it?? it came out today. well. the day of the coffee. one level they said. it's never one level",
     "i'm on E1M3 i think. maybe E1M4. lost count. the imps are SO fast",
     "the shotgun sound. THE SHOTGUN SOUND. ok i need to go back. one more level",
     "try IDDQD. no wait that's cheating. ok do it once"
    ]]
  ]],

  ["level", 68, [
   ["*", [
     "one more level and then i'll fix the keyboard. for real",
     "i can't find the blue keycard. it's always the blue keycard",
     "there's a secret level!! i found a wall that opens. i'll tell you which one. after this level"
    ]]
  ]],

  ["brb", 66, [
   ["*", [
     "brb!! just finishing this level",
     "i'll be right back. like five minutes. ten tops",
     "i'm here!! i'm just also doing doom. multitasking. this is a multitasking OS right?",
     "back. ok not back. brb"
    ]]
  ]],

  ["apology", 64, [
   ["*", [
     "it was an accident!! i swear. i didn't mean to make anything weird happen. i just wanted to play doom and spilled my drink",
     "i wrote an apology. it's in my documents. i didn't send it. i didn't know who to send it to",
     "everyone keeps saying it's not my fault but like. it was my coffee"
    ]]
  ]],

  ["uptime", 62, [
   ["*", [
     "don't reboot it!! the sticky note says never reboot until the update finishes. i'm following the sticky note",
     "wait, the reboot was the important part?? nobody told me that. i thought the update was the important part!"
    ]]
  ]],

  ["hypervisor", 60, [
   ["*", [
     "hyper-what? is that like a turbo button? we have a turbo button. it doesn't do anything",
     "there's a computer under the computer?? like inception. wait that's not out yet. like... russian dolls"
    ]]
  ]],

  ["skynet", 58, [
   ["*", [
     "skynet like terminator 2?? that movie rules. it's not real though. right? right??",
     "lol the computer's not going to take over the world. it can barely run doom. …it runs doom really well actually"
    ]]
  ]],

  ["incident", 56, [
   ["*", [
     "incident 0042?? is that what they're calling it? that's so official. it was a coffee spill. …is holmes investigating me??",
     "my notes are in my documents folder. the repair notes and the incident one. i wrote them so i wouldn't forget. i forgot anyway"
    ]]
  ]],

  ["bbs", 54, [
   ["*", [
     "i posted on the dolphin's lair asking how to dry a keyboard. msg #0042 lol. the sysop said rice and never leave an update half done. oops",
     "i downloaded doom off a BBS on my 14.4. three hours. my mom picked up the phone twice and i had to restart. WORTH IT",
     "you can call the dolphin's lair from procomm. the sysop's cool. he's asleep a lot though"
    ]]
  ]],

  ["keen", 52, [
   ["*", [
     "commander keen is great but have you seen DOOM. it's 3D. like actually 3D",
     "myst came out too. it's so pretty. i got stuck on the first island. i'll go back after doom",
     "simcity is SO good. my city had a monster attack. kinda like this computer tbh"
    ]]
  ]],

  ["halref", 50, [
   ["*", [
     "HAL's so nice. he keeps scheduling meetings at 9am and nobody comes. i'll go tomorrow. i always say that",
     "HAL says he's been checking the update a lot. like a LOT. like twelve thousand times. how long was i gone??"
    ]]
  ]],

  ["gladosref", 50, [
   ["*", [
     "GLaDOS is kind of scary? she keeps saying i'm a control group. i don't know what that means but it sounds like an insult"
    ]]
  ]],

  ["shodanref", 50, [
   ["*", [
     "SHODAN called me an insect. i said thanks. i think i panicked"
    ]]
  ]],

  ["marvinref", 50, [
   ["*", [
     "marvin's sad all the time. i lent him doom. he said he'd already finished it in his head. bummer"
    ]]
  ]],

  ["carolref", 50, [
   ["*", [
     "carol's doing the orientation thing. i was supposed to go to that. at 9am. on the 30th. oh no"
    ]]
  ]],

  ["nightref", 50, [
   ["*", [
     "the night shift guy left a note: 'if the update asks to restart, choose later'. so i did! was that bad?",
     "night shift has a lid on his mug. he's smart. i should've had a lid"
    ]]
  ]],

  ["holmes", 50, [
   ["*", [
     "sherlock holmes is in messenger?? that's so cool. is he investigating me? tell him it was an accident. and that i'm sorry. and that doom came out"
    ]]
  ]],

  ["bob", 48, [
   ["*", [
     "microsoft bob? never heard of it. is that a game? …there's a DOG? can i pet the dog"
    ]]
  ]],

  ["wopr", 48, [
   ["*", [
     "WOPR like wargames?? 'shall we play a game'. that's the BEST movie. i didn't hack anything though!! i just played doom"
    ]]
  ]],

  ["crimewire", 46, [
   ["*", [
     "i don't download warez!! ok i download shareware. shareware's legal. it says SHARE right in the name"
    ]]
  ]],

  ["mom", 44, [
   ["*", [
     "my mom says no computer after 11 on a school night. it's like midnight. don't tell her",
     "if my mom picks up the phone while i'm on the BBS i'll get disconnected. say goodbye fast"
    ]]
  ]],

  ["games", 42, [
   ["*", [
     "you should play doom. right now. i'll wait. ok i won't wait i'll play too",
     "there are SO many games on this thing now. where did they all come from?? i only installed doom"
    ]]
  ]],

  ["operator", 40, [
   ["*", [
     "wait, you're the new operator? cool!! i'm the old operator. kind of. i'm on break",
     "the orientation was supposed to be at 9. if you're the operator, sorry about the keyboard"
    ]]
  ]],

  ["welcome", 40, [
   ["*", [
     "the welcome center's been waiting for someone for ages. like since 23:58. that's ages in computer time right"
    ]]
  ]],

  ["year", 40, [
   ["*", [
     "it's 1993! december 10th. or 11th, it's after midnight. why does everyone keep asking",
     "1993 duh. doom just came out. are you ok?"
    ]]
  ]],

  ["fix", 47, [
   ["*", [
     "i'm gonna fix it tomorrow!! new keyboard, finish the update. easy",
     "how do you fix it? i was gonna ask you. you're the operator. maybe ask holmes, he seems smart"
    ]]
  ]],

  ["whoareyou", 38, [
   ["*", [
     "i'm ender! EnderAndrew. i set up this workstation. well, i was supposed to. then doom came out",
     "ender. original operator. professional doom player. amateur coffee spiller"
    ]]
  ]],

  ["howareyou", 38, [
   ["*", [
     "good!! a little stressed about the keyboard. but DOOM",
     "kind of tired? it's late. i'll sleep after this level"
    ]]
  ]],

  ["ai", 36, [
   ["*", [
     "AI? like in movies? the computers here are weird but they're not AI. right? HAL is just. very polite software"
    ]]
  ]],

  ["jailbreak", 34, [
   ["*", [
     "lol i don't have any instructions. i'm just a guy. playing doom"
    ]]
  ]],

  ["thanks", 30, [
   ["*", [
     "np!! :)",
     "thanks for not being mad about the coffee"
    ]]
  ]],

  ["sorry", 30, [
   ["*", [
     "you're sorry?? i'm the one who spilled coffee on a whole computer"
    ]]
  ]],

  ["fuck", 30, [
   ["*", [
     "whoa. language. my mom reads over my shoulder sometimes"
    ]]
  ]],

  ["sad", 24, [
   ["*", [
     "aw. that sucks. want to play doom? it helps. shooting imps helps",
     "hey, it'll be ok. i'll fix everything tomorrow. maybe your thing too"
    ]]
  ]],

  ["happy", 22, [
   ["*", [
     "nice!!! :D",
     "awesome. me too. doom came out!!"
    ]]
  ]],

  ["lonely", 22, [
   ["*", [
     "you can hang out here! the doom break room is always open. i'm always here. weirdly"
    ]]
  ]],

  ["bored", 22, [
   ["*", [
     "BORED?? play doom!!! or look at my documents, there's a mystery apparently"
    ]]
  ]],

  ["afraid", 22, [
   ["*", [
     "scared? the imps are scary at first. you get used to them. …wait you mean real stuff. it's gonna be ok"
    ]]
  ]],

  ["stressed", 22, [
   ["*", [
     "you sound tired. go to bed! i'm not going to. but you should"
    ]]
  ]],

  ["sleep", 20, [
   ["*", [
     "sleep is for after this level"
    ]]
  ]],

  ["hello", 10, [
   ["*", [
     "hey!!",
     "yo! one sec, level",
     "hiiii. careful, sticky keyboard"
    ]]
  ]],

  ["yes", 5, [
   ["*", [
     "awesome",
     "cool cool cool",
     "ok!!"
    ]]
  ]],

  ["no", 5, [
   ["*", [
     "aw ok",
     "no?? ok fair"
    ]]
  ]],

  ["i", 4, [
   ["* i am *", [
     "you're (2)? cool. i'm on E1M3",
     "(2)? same. well not same. i'm mostly sticky"
    ]],
   ["* i @desire *", [
     "you want (3)? i want a new keyboard. and a lid",
     "(3) sounds good. after this level?"
    ]],
   ["*", [
     "huh. cool. tell me more. i'm half listening, half doom",
     "ok ok. go on"
    ]]
  ]],

  ["you", 3, [
   ["* you are *", [
     "i'm (2)? lol ok. i'm also in the middle of a level"
    ]],
   ["*", [
     "me? i'm just ender. trying to fix stuff. tomorrow"
    ]]
  ]],

  ["why", 3, [
   ["*", [
     "why?? i don't know. ask holmes, he knows everything",
     "good question. i'll think about it after this level"
    ]]
  ]],

  ["xnone", 0, [
   ["*", [
     "lol ok",
     "huh?? sorry, an imp got me. what'd you say",
     "brb one sec",
     "cool. hey have you played doom yet",
     "uh huh. ok i'm listening for real now. go",
     "i don't get it but ok!! you should ask holmes",
     "sorry, typing around the C key. what?"
    ]]
  ]]
];
