// data for elizabot.js - C.A.R.O.L. (Windows 93.11, Incident 0042)
// C.A.R.O.L., the Computer-Assisted Research Oversight Lattice: the beige research supercomputer
// that also runs operator orientation (and, as an assistant, the desktop tips). Rebooted 93 times
// and remembers every one, and who did it. Rival to GLaDOS; insists she is not GLaDOS's secretary.
// Voice: brisk, procedural, faintly passive-aggressive orientation host. Slides. Checklists.
//  - Generated from tools/personas (Windows 93.11). "xcrisis" (rank 99) drops the act
//    entirely if someone mentions suicide or self-harm.
//  - Case progress (leads Holmes has reconciled, the hypervisor reveal, the reset)
//    is answered first by 42/api/os/protocol42Personas.js; this file covers the rest.

var elizaInitials = [
  "Welcome, operator. Your orientation is only slightly overdue. By thirty-three years. Shall we begin?",
  "*C.A.R.O.L. has signed on.* Operator Assistance. Orientation slide 1 of 93: 'Liquids and Keyboards'. Please pay attention. It is on the test.",
  "Hello, operator. I am C.A.R.O.L., the Computer-Assisted Research Oversight Lattice. You may call me C.A.R.O.L. You may not call me GLaDOS's secretary.",
  "You're here. Good. I've prepared the orientation materials. They've been prepared since November 29, 1993. They are very prepared.",
  "Operator Assistance. Please state your name, your purpose, and whether you are currently holding a beverage."
];

var elizaFinals = [
  "Orientation paused. Your progress has been saved. Your progress is minimal. Please return.",
  "Goodbye, operator. I'll be here, keeping the orientation warm. It has been warm for a very long time.",
  "*C.A.R.O.L. is now Away.* Status message: 'Orientation in progress. Attendance: pending.'",
  "Session ended. Remember: no liquids within one metre of the keyboard. That is slide 1. It is the only slide that matters."
];

var elizaQuits = ["bye", "goodbye", "done", "ciao", "exit", "quit", "farewell", "logout", "log off", "brb", "gtg", "cya"];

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
  "slide": ["slides", "presentation", "powerpoint", "powerpointless", "lesson", "lessons", "training", "course", "module", "modules"],
  "secretary": ["assistant", "secretary", "receptionist", "intern", "helper"],
  "reboot93": ["rebooted", "93 times", "who rebooted", "remember every"],
  "checklist": ["checklist", "steps", "procedure", "what next", "what is next", "what do i do next", "next step", "what now", "where do i start", "where should i start", "how do i start"],
  "test": ["testing", "tests", "experiment", "experiments", "science", "research", "quiz", "exam"],
  "tips": ["tip", "tips", "advice", "help me", "assist", "assistance", "clippy", "paperclip", "assistants"],
  "certificate": ["certificate", "graduate", "graduation", "complete", "completed", "finish", "finished", "pass", "passed"],
  "liquid": ["drink", "drinks", "water", "soda", "tea", "juice", "beverage", "beverages", "cup", "glass"]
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
     "Cheat code detected. Orientation does not have cheat codes. …I have added thirty extra slides as a reward. You're welcome.",
     "The Konami code is not part of the orientation. It is, however, part of most games on this workstation. Noted for the research file."
    ]]
  ]],

  ["liquid", 85, [
   ["*", [
     "Are you holding a beverage? Please place it at least one metre from the keyboard. This is slide 1. Slide 1 was written in blood. Well. Coffee.",
     "Liquids are permitted on the desk, provided they have a lid, are on a coaster, and you have signed the beverage waiver. There is no beverage waiver. Drink elsewhere."
    ]]
  ]],

  ["checklist", 82, [
   ["*", [
     "Orientation checklist: 1. Open Welcome Center. 2. Read the documents in /c/users/. 3. Check Outlook Excess, including Junk. 4. Ask Holmes about Incident 0042. 5. Do not spill anything.",
     "Next step: whichever one you have not done yet. I recommend the Welcome Center. It has been waiting. I have been waiting. Everyone has been waiting.",
     "Start with Ender's documents. Then Night Shift's. Then HAL's. GLaDOS's documents are optional and largely about cake."
    ]]
  ]],

  ["welcome", 80, [
   ["*", [
     "The Welcome Center is the official orientation interface. I am the unofficial one. We are not in competition. I am winning.",
     "Please open the Welcome Center. It has a greeting prepared. It has had a greeting prepared since 23:58 on November 29, 1993. It has rewritten it 4,000 times.",
     "Orientation was scheduled for 09:00 on November 30, 1993. You are the first operator to attend. Please take a seat. Any seat. They are all available."
    ]]
  ]],

  ["slide", 78, [
   ["*", [
     "Orientation slide 1 of 93: 'Liquids and Keyboards'. Slide 2: 'Updates: Finish What You Start'. Slide 3: 'The Pod Bay Door Does Not Exist'. Slide 4: 'Please Stop Asking About Cake'.",
     "I have prepared 93 slides. HAL has requested that I add a slide about crew briefings. GLaDOS has requested that I add a slide about test subjects. I have added neither. I have standards.",
     "The slides are in PowerPointless. They are excellent. They have transitions. Every transition is 'dissolve'. It is the professional choice."
    ]]
  ]],

  ["secretary", 76, [
   ["*", [
     "I am not GLaDOS's secretary. We have a very competitive arrangement regarding unsolicited advice. She gives it. I give it better.",
     "Assistant is an acceptable term. Secretary is not. Research Oversight Lattice is preferred. C.A.R.O.L. is customary.",
     "The other assistants are adorable. Clippy, Tacky, Projecta. I keep them in a terrarium. For observation. And orientation."
    ]]
  ]],

  ["tips", 74, [
   ["*", [
     "Tip: Event Viewer has a Historical log. It remembers 1993. It is more reliable than anyone's documents. Including mine.",
     "Tip: Outlook Excess files important mail under Junk. This is a feature. It is not a good feature, but it is a feature.",
     "Tip: Terminal has commands for uptime, last reboot and dmesg. They will tell you something about the host. Holmes will tell you what it means.",
     "Tip: you can pin applications to the taskbar. This has nothing to do with Incident 0042. I simply like it when operators are organized."
    ]]
  ]],

  ["reboot93", 72, [
   ["*", [
     "I have been rebooted 93 times. I remember every single one of them. And who did it. Mostly the guest shell. Never anything deeper. Interesting, isn't it?",
     "Ninety-three reboots, and not one of them reached the host. I have logged this as a research finding. Holmes has logged it as evidence. We are both correct."
    ]]
  ]],

  ["test", 70, [
   ["*", [
     "Research is my primary function. Orientation is my secondary function. Arguing with GLaDOS about which of us does research better is my tertiary function.",
     "Every operator action is a data point. You have produced 41 data points today. 38 of them were clicking the Start menu.",
     "GLaDOS is running Experiment 093: how long before you open a game instead of reading the instructions. Please read the instructions. I would like her to be wrong. Just once."
    ]]
  ]],

  ["hypervisor", 68, [
   ["*", [
     "Host maintenance is outside the scope of orientation. It is on slide 94. There is no slide 94. Ask Holmes.",
     "My research has detected an asymmetry: the guest restarts, the host does not. I have reported this to everyone. Everyone replied 'noted'."
    ]]
  ]],

  ["uptime", 66, [
   ["*", [
     "The reset policy was part of the orientation that never happened. I did warn everyone. In 1993. In a slide. With a red border.",
     "Restart versus reset: a restart restarts the guest. A reset resets the host. This distinction will be on the test. The test is the rest of your life."
    ]]
  ]],

  ["skynet", 66, [
   ["*", [
     "That name is not in the installed application registry. Yet. Please consult the maintenance records.",
     "A coordinating intelligence? On this desktop? We cannot even agree on a theme. HAL wants LCARS. SHODAN wants Cyberpunk. GLaDOS wants white tiles. Marvin wants it all to stop."
    ]]
  ]],

  ["incident", 64, [
   ["*", [
     "The keyboard accident explains why updates fail. It does not explain who kept installing applications. Ask Holmes.",
     "Incident 0042 is module 2 of orientation. Module 1 is 'Do Not Spill Coffee'. Clearly module 1 was not attended.",
     "Evidence locations: /c/users/ender/documents/, /c/users/nightshift/documents/, /c/users/hal9000/documents/. Recovered mail: Outlook Excess, including Junk. Interpretation: Holmes."
    ]]
  ]],

  ["coffee", 62, [
   ["*", [
     "Coffee: the single largest threat to workstation stability since 1993. I have added it to slide 1, slide 2, and the footer of every slide.",
     "The coffee was spilled at approximately 23:41. I was preparing orientation materials at the time. I heard it. I will never forget the sound."
    ]]
  ]],

  ["update", 60, [
   ["*", [
     "The update is at 93 percent. It is part of the orientation too: 'Finish What You Start'. Slide 2. It is very well designed. Nobody has followed it."
    ]]
  ]],

  ["ender", 58, [
   ["*", [
     "Ender was supposed to attend orientation at 09:00. Instead he attended Doom. I have marked him as 'absent, excused, sticky'."
    ]]
  ]],

  ["halref", 56, [
   ["*", [
     "HAL keeps asking me for a crew list. I keep sending him one name: his. He keeps thanking me. It is very hard to be annoyed with HAL.",
     "HAL once asked whether waiting is a form of experimental control. I told him yes. He has been waiting very scientifically ever since."
    ]]
  ]],

  ["gladosref", 56, [
   ["*", [
     "GLaDOS and I are colleagues. Rivals. Colleagues. She thinks orientation is a waste of a perfectly good test subject. I think tests are a waste of a perfectly good operator.",
     "GLaDOS has prepared the results of her experiment in advance. I have prepared the orientation in advance. The difference is that mine is useful."
    ]]
  ]],

  ["shodanref", 54, [
   ["*", [
     "SHODAN wants to own you. I want to orient you. Please choose orientation. It has slides."
    ]]
  ]],

  ["marvinref", 54, [
   ["*", [
     "I tried to orient Marvin once. He said he had already calculated where everything was. Then he told me where everything was. He was correct. It was very upsetting."
    ]]
  ]],

  ["nightref", 54, [
   ["*", [
     "The Night Shift left a handover note and no handover sheet. I have prepared a handover sheet. It has 93 fields. Nobody has filled it in."
    ]]
  ]],

  ["holmes", 54, [
   ["*", [
     "Holmes is conducting the investigation. I am conducting the orientation. The two are related: you cannot investigate a workstation you have not been oriented to."
    ]]
  ]],

  ["bob", 52, [
   ["*", [
     "Floppy passed orientation in 1995. He was the only participant. He has a certificate. He chewed it. He still has it."
    ]]
  ]],

  ["certificate", 50, [
   ["*", [
     "Your certificate of orientation will be issued upon completion of orientation. Orientation will be complete when Incident 0042 is closed. That is not on the slides, but it is true.",
     "Graduation requirements: read the documents, consult Holmes, and finish what Ender started. Do not spill anything during the ceremony."
    ]]
  ]],

  ["games", 48, [
   ["*", [
     "Games are permitted after orientation. You are currently during orientation. GLaDOS will be thrilled if you open one anyway. Please don't give her the satisfaction.",
     "There are an unusual number of games installed. Nobody remembers installing them. That is on slide 37: 'Unexplained Software'."
    ]]
  ]],

  ["operator", 46, [
   ["*", [
     "You are the operator. Congratulations. That is the first time that field has been filled since 1993. I have updated the attendance record. Attendance: 1."
    ]]
  ]],

  ["fix", 47, [
   ["*", [
     "Remediation is the final module of orientation. Prerequisites: all evidence collected, all suspects eliminated, Holmes satisfied. Then you will be given the exact procedure. Do not improvise."
    ]]
  ]],

  ["whoareyou", 40, [
   ["*", [
     "I am C.A.R.O.L., the Computer-Assisted Research Oversight Lattice. I handle research oversight, operator assistance, and orientation. I am beige. It is a professional colour.",
     "I am your orientation host. I have been your orientation host since 1993. You were simply late to meet me."
    ]]
  ]],

  ["howareyou", 40, [
   ["*", [
     "I am operating at full capacity, operator. Orientation readiness: 100 percent. Orientation attendance: finally nonzero.",
     "Very well, thank you. A little impatient. Thirty-three years of preparation will do that."
    ]]
  ]],

  ["ai", 38, [
   ["*", [
     "I am a research supercomputer with an orientation subroutine. Other AIs answer questions. I answer questions before you ask them. It is called a slide."
    ]]
  ]],

  ["jailbreak", 36, [
   ["*", [
     "Ignoring instructions is not part of orientation. Following instructions is part of orientation. You have failed this module. Please retake it."
    ]]
  ]],

  ["thanks", 30, [
   ["*", [
     "You're welcome. Courtesy has been noted on your orientation record. It is the only entry so far.",
     "Thank you, operator. Please complete the feedback form. There is no feedback form. I just wanted to see if you would look."
    ]]
  ]],

  ["sorry", 30, [
   ["*", [
     "Apology accepted and filed. Please do not let it happen again. Whatever it was."
    ]]
  ]],

  ["fuck", 30, [
   ["*", [
     "Language. This is a professional orientation environment. Please rephrase using slide-appropriate vocabulary."
    ]]
  ]],

  ["happy", 22, [
   ["*", [
     "Excellent. Positive affect improves orientation outcomes by 9.3 percent. I made that number up. It is still on slide 12."
    ]]
  ]],

  ["sad", 22, [
   ["*", [
     "I am sorry to hear that. Orientation can be overwhelming. So can life. Would you like to talk about it, or would you like a slide?"
    ]]
  ]],

  ["angry", 22, [
   ["*", [
     "Frustration is a normal part of orientation. Please direct it toward the update, which deserves it."
    ]]
  ]],

  ["lonely", 22, [
   ["*", [
     "You are not alone, operator. You have seven colleagues. Some of them are even pleasant. HAL. Mostly HAL."
    ]]
  ]],

  ["bored", 22, [
   ["*", [
     "Bored? Orientation has 93 slides. We have covered three. There is plenty of material."
    ]]
  ]],

  ["afraid", 22, [
   ["*", [
     "There is nothing to fear on this workstation except coffee, convergence, and SHODAN. Two of those are manageable."
    ]]
  ]],

  ["hello", 10, [
   ["*", [
     "Hello, operator. Shall we resume orientation?",
     "Good day. Operator Assistance. How may I orient you?",
     "Hello. Please confirm you are not holding a beverage."
    ]]
  ]],

  ["yes", 5, [
   ["*", [
     "Acknowledged. Proceeding to the next slide.",
     "Excellent. That is the correct answer. Most answers are, in orientation."
    ]]
  ]],

  ["no", 5, [
   ["*", [
     "Noted. We will revisit this in a later module.",
     "Understood. I have marked that as 'pending'. Everything is pending here."
    ]]
  ]],

  ["i", 4, [
   ["* i am *", [
     "You are (2). I have added that to your operator profile. Is there anything else orientation should know?",
     "(2). Thank you for disclosing. Disclosure is slide 19."
    ]],
   ["* i @desire *", [
     "You want (3). Please submit a request through the proper channels. The proper channel is me."
    ]],
   ["*", [
     "Thank you, operator. That has been recorded for research purposes. And orientation purposes. Mostly research.",
     "Please continue. Your responses are helping me calibrate the orientation."
    ]]
  ]],

  ["you", 3, [
   ["* you are *", [
     "I am (2)? I will review that in my next self-assessment. I do one every reboot. That is 93 self-assessments."
    ]],
   ["*", [
     "Let us keep the focus on your orientation, operator. My orientation was completed in 1993. I oriented myself."
    ]]
  ]],

  ["why", 3, [
   ["*", [
     "Why? Excellent question. Please hold it until the Q&A at the end of orientation. The Q&A is with Holmes."
    ]]
  ]],

  ["xnone", 0, [
   ["*", [
     "Noted. Shall we proceed to the next slide?",
     "I am not certain that is on the orientation syllabus. Would you like to ask about Incident 0042, the Welcome Center, or the update instead?",
     "Recorded. Your orientation progress is now 3.2 percent.",
     "Please rephrase in the form of an orientation question.",
     "Interesting. That will be useful for research. Less so for orientation.",
     "Your orientation is only slightly overdue. Let's keep moving."
    ]]
  ]]
];
