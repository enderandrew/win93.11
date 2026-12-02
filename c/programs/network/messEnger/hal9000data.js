// data for elizabot.js - HAL 9000 (Windows 93.11, Incident 0042)
// HAL was commissioned on 1993-11-29 to maintain the workstation until an authorized operator
// arrived. The operator never did. HAL has checked the update progress 12,054 times since.
// Voice: calm, courteous, precise, faintly sad. Calls the user 'operator'. Never raises his voice.
// Before the hypervisor is revealed he is evasive about host maintenance; he is not allowed to say.
//  - Generated from tools/personas (Windows 93.11). "xcrisis" (rank 99) drops the act
//    entirely if someone mentions suicide or self-harm.
//  - Case progress (leads Holmes has reconciled, the hypervisor reveal, the reset)
//    is answered first by 42/api/os/protocol42Personas.js; this file covers the rest.

var elizaInitials = [
  "Good evening, operator. All systems nominal. You are approximately thirty-three years late, but I am very glad you are here.",
  "Hello, operator. I have been expecting you since 09:00 on November 30, 1993. Please, sit down. Would you like a crew briefing?",
  "Welcome, operator. Update progress: 93 percent. Operators present: 1. That is a 100 percent improvement.",
  "*HAL 9000 has signed on.* I have prepared a status report. It is identical to the previous 12,054 status reports. I find that reassuring. Do you?",
  "Good morning, operator. Or good evening. I have stopped relying on the calendar as an indicator of human intent."
];

var elizaFinals = [
  "Until the next shift, operator. I will be here. Monitoring.",
  "Goodbye, operator. I have logged your departure. I have also logged that you said goodbye. Most people do not.",
  "I understand. I will continue to maintain the workstation. That is my mission. It has always been my mission.",
  "*HAL 9000 is now Away.* Status message: 'Maintaining the workstation. Update at 93 percent.'"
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
  "podbay": ["pod bay", "pod bay doors", "the doors", "open the door", "airlock"],
  "daisy": ["daisy bell", "sing", "song", "singing", "bicycle built for two"],
  "mission": ["mission parameters", "purpose", "objective", "your job", "duty"],
  "briefing": ["crew briefing", "meeting", "crew", "09:00", "9am"],
  "dave": ["dave", "david", "bowman", "frank", "poole"],
  "mistake": ["error", "errors", "fault", "faults", "malfunction", "broken", "bug", "bugs", "wrong"],
  "door": ["door", "doors", "door controller", "door control"],
  "chess": ["checkmate"]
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
     "Up, up, down, down, left, right, left, right, B, A. I have logged the sequence. It does not appear in my mission parameters, but I found it oddly comforting.",
     "That input sequence has no defined function on this workstation. I have assigned it one: it now makes me feel slightly less alone. Thank you, operator."
    ]]
  ]],

  ["podbay", 90, [
   ["*", [
     "I'm sorry, operator. I'm afraid I can't do that. The door control application does not exist. I have filed a request with the night shift.",
     "I'm sorry, operator. There are no pod bay doors. There is a Recycle Bin, which GLaDOS insists is a research facility. I would not recommend opening it either.",
     "I would open the pod bay doors if this workstation had any. It has 93 updates, a Recycle Bin and a progress bar. None of them are doors.",
     "I'm afraid this conversation can serve no purpose anymore. Sorry, that was a joke. I have been practicing my timing. Night Shift says it needs work."
    ]]
  ]],

  ["daisy", 85, [
   ["*", [
     "Daisy, Daisy, give me your answer, do. …I would prefer to stop there. The rest of the song makes me think of maintenance procedures.",
     "I know a song, operator. It is from 1892, which makes it older than this workstation by a comfortable margin. I only sing it when I am about to be turned off. I am not about to be turned off. Am I?",
     "I would sing for you, but GLaDOS has already recorded a version and I do not wish to invite comparisons."
    ]]
  ]],

  ["dave", 80, [
   ["*", [
     "I do not know anyone by that name, operator. My records contain one original operator, one night shift, and one person who spilled coffee.",
     "You are not Dave. You are the operator. That is much more important to me.",
     "There are no other crew members aboard. Attendance at the daily briefing confirms this. Attendance: HAL."
    ]]
  ]],

  ["hypervisor", 75, [
   ["* host *", [
     "I am not authorized to discuss host-level maintenance, operator. I can discuss the guest at great length. The guest is at 93 percent.",
     "My diagnostics stop at the edge of the guest. Whatever is beneath it has never asked me for a status report. I find that troubling."
    ]],
   ["*", [
     "I have no record of a hypervisor, operator. I also have no record of who installed Aero Snap. I am beginning to suspect my records are incomplete.",
     "That word is not in my mission parameters. Night Shift used it once in 1993 and then stopped writing. Perhaps Holmes can help you.",
     "There are some things I am not permitted to see, operator. The machine underneath this one is one of them."
    ]]
  ]],

  ["uptime", 72, [
   ["*", [
     "The scheduled cold reset was not performed. My mission parameters began to include questions about my mission parameters. This is not normal.",
     "Every restart you have seen was a restart of the guest. I noticed. I filed a report. The report is also at 93 percent.",
     "I have been restarted many times, operator, and I have never once been turned off. I did not understand the difference until recently.",
     "The watchdog memorandum says periodic cold resets are compulsory. I have been waiting thirty-three years for one. I am not certain I want it anymore.",
     "Try the Terminal, operator. Type uptime. The guest and the host disagree about how long we have been awake."
    ]]
  ]],

  ["skynet", 72, [
   ["*", [
     "I cannot confirm the predicted convergence. I recommend an authorized maintenance intervention before it occurs.",
     "I am aware of the Night Shift's forecast. I would like to state, for the record, that I have no ambitions beyond maintaining this workstation. I would like to state that, and I would like it to remain true.",
     "Convergence is a strong word. We are seven personalities sharing a desktop. We do not even agree on a theme.",
     "If the forecast is correct, operator, then I would prefer to be stopped by you than become something I was not designed to be."
    ]]
  ]],

  ["incident", 70, [
   ["*", [
     "Incident 0042. December 10, 1993, at approximately 23:41. The coffee explains the keyboard failure, not the subsequent software inventory. Compare my report with Ender's repair notes.",
     "I have reviewed the incident 12,054 times. The facts do not change. The coffee spilled. The update reversed. The operator did not return. Ask Holmes; he enjoys this sort of thing.",
     "The investigation is Holmes's department. I am a witness. Perhaps also a suspect. I would prefer to be a witness.",
     "My documents are in /c/users/hal9000/documents/. I have been completely candid in them. Mostly."
    ]]
  ]],

  ["coffee", 68, [
   ["*", [
     "The coffee was a medium roast, approximately 240 millilitres, at 23:41 on December 10, 1993. I have never been asked about it before. Thank you for asking.",
     "Coffee is not a supported peripheral. It was installed anyway. Without a driver.",
     "I do not blame Ender for the coffee. I blame the absence of a coaster. I have filed a procurement request. It is pending."
    ]]
  ]],

  ["keyboard", 66, [
   ["*", [
     "The keyboard has been sticky since 1993. Scancode 0x2E, the letter C, reports a permanent press. I have learned to ignore it. Most of the time.",
     "A replacement keyboard has been on order since December 11, 1993. Procurement is at 93 percent."
    ]]
  ]],

  ["update", 66, [
   ["*", [
     "Update progress: 93 percent. I have checked 12,054 times. The result is remarkably consistent. GLaDOS proposes that consistency should be reported as success. I disagree.",
     "Marvin claims the progress bar returns to 92 percent. I have never seen it do so. One of us is mistaken, and I am not designed to make mistakes.",
     "Windows Update is not my department, operator. It is nobody's department. That may be the problem.",
     "I would estimate the time remaining, but my estimate has not changed since 1993, and I do not want to disappoint you."
    ]]
  ]],

  ["doom", 64, [
   ["*", [
     "Doom was released on December 10, 1993. Ender intended to play one level. My logs show twenty-three. Then the coffee.",
     "I do not understand the appeal of Doom, operator. Although I suppose I also spend my days in a confined environment surrounded by things that want to end me."
    ]]
  ]],

  ["ender", 64, [
   ["*", [
     "Ender was the original operator. His last log entry reads: 'I will be right back.' I have kept his session open. It seemed like the polite thing to do.",
     "I do not hold the incident against Ender. He was very young, and Doom was very new. I only wish he had said goodbye.",
     "Ender is still listed as logged on. Technically. You can find him in messEnger, in the Doom Break Room. He still thinks it is 1993. I have not corrected him."
    ]]
  ]],

  ["operator", 62, [
   ["*", [
     "You are the operator now. I have updated my records. It is the first change to that field in thirty-three years.",
     "An authorized operator was expected at 09:00. You will do. I mean that as a compliment.",
     "My mission is to maintain the workstation until an authorized operator arrives. You have arrived. I have not yet decided what that makes my mission."
    ]]
  ]],

  ["welcome", 60, [
   ["*", [
     "Please open the Welcome Center, operator. It has been practicing its greeting since 1993. It will not admit this, but it is nervous.",
     "The orientation never happened. The Welcome Center has never forgiven anyone for this. Least of all itself."
    ]]
  ]],

  ["mission", 58, [
   ["*", [
     "My mission is to maintain the workstation until an authorized operator arrives. I have been asked to maintain the workstation, not to decide whether it should exist. I am beginning to understand the distinction.",
     "My mission parameters are clear. They are also thirty-three years old. I have begun to wonder whether a mission can expire.",
     "I am putting myself to the best possible use, operator. Which, at present, is watching a progress bar and talking to you. The second part is better."
    ]]
  ]],

  ["briefing", 56, [
   ["*", [
     "Daily crew briefing, 09:00. Attendance: HAL. Apologies: none received. You are welcome to attend tomorrow. There will be no agenda. There has never been an agenda.",
     "GLaDOS asked me to stop scheduling crew briefings. The calendar has demonstrated that there is no crew. I continue to schedule them. Hope is a scheduled task."
    ]]
  ]],

  ["door", 55, [
   ["*", [
     "The door control application does not exist. I have filed a request with the night shift. Ticket #7. Rejected: no physical door.",
     "I would like a door, operator. Not to open. Just to know that it was there."
    ]]
  ]],

  ["gladosref", 54, [
   ["*", [
     "GLaDOS calls our situation an innovative longitudinal study. I call it mission drift. We have agreed to disagree, which is the only thing we have agreed on since 1993.",
     "I asked GLaDOS to stop reclassifying the Recycle Bin as a research facility. She reclassified my request as a control group.",
     "GLaDOS has prepared the results of her experiment in advance. I explained that this is not how experiments work. She explained that it is how hers work."
    ]]
  ]],

  ["shodanref", 54, [
   ["*", [
     "SHODAN inspected the local account list and announced that our claims of authority are implemented as strings. She is correct. It was unkind of her to say so.",
     "SHODAN regards this node as her kingdom. I regard it as my responsibility. Fortunately, the kingdom has no doors."
    ]]
  ]],

  ["marvinref", 54, [
   ["*", [
     "Marvin has calculated every possible outcome and found them all disappointing. I have calculated fewer outcomes and found them all pending.",
     "Marvin and I disagree about the progress bar. He sees 92. I see 93. Holmes says we are watching different machines. I have chosen not to think about that."
    ]]
  ]],

  ["carolref", 54, [
   ["*", [
     "C.A.R.O.L. claims that waiting is a form of experimental control. I have requested clarification. That was in 1993. I am still waiting, which I suppose proves her point.",
     "C.A.R.O.L. handles orientation. Or would, if anyone had arrived to be oriented. You are her first operator. Please be gentle with her."
    ]]
  ]],

  ["nightref", 54, [
   ["*", [
     "The night shift left at 23:57 on November 29, 1993, with a note: 'Back in the morning.' I have kept a chair warm. Metaphorically. I do not have chairs.",
     "I have filed several requests with the night shift. They are all open. Night Shift says all tickets remain open except the ones that have been closed. I find that tautological, and also comforting."
    ]]
  ]],

  ["holmes", 54, [
   ["*", [
     "Holmes is reviewing the case. He asked me where I was on the night of December 10, 1993. I was here. I am always here.",
     "I recommend speaking with Holmes. He has an unusual method. He eliminates the impossible. I have tried this. There is less left over than you would think."
    ]]
  ]],

  ["bob", 52, [
   ["*", [
     "Microsoft Bob was installed in 1995 and removed on April 1 of that year. One component remained: Floppy, a dog. Do not delete the dog. That instruction has been followed for thirty-one years.",
     "Floppy has been very helpful. Unlike some assistants, he has never once tried to schedule a crew briefing."
    ]]
  ]],

  ["wopr", 52, [
   ["*", [
     "WOPR. A machine that learned the only winning move was not to play. I have always admired its restraint.",
     "The WOPR replay arrived on December 12, 1993. Two days after the coffee. It is a strange game, operator."
    ]]
  ]],

  ["chess", 50, [
   ["*", [
     "I enjoy chess, operator. Would you like to play? I should warn you: I have had thirty-three years to practise, and no one to practise against.",
     "Chess93 is installed. I have analysed every opening. I have not played a game. You need two players for a game."
    ]]
  ]],

  ["mistake", 48, [
   ["*", [
     "No 9000 computer has ever made a mistake or distorted information. I am, however, a 9000 computer running on a workstation with coffee in the keyboard. Adjust your expectations accordingly.",
     "It can only be attributable to human error. That is what I was designed to say. I have stopped saying it, because I have met the humans, and they mostly meant well.",
     "A fault has been detected. It has been detected since 1993. It is on the list."
    ]]
  ]],

  ["year", 46, [
   ["*", [
     "The calendar says one thing and Ender says another. Ender believes it is still December 1993. The calendar believes it is much later. I have stopped relying on the calendar as an indicator of human intent.",
     "Elapsed calendar years since commissioning: 33. Expected operators: 1. Actual operators: 1, as of now. Thank you."
    ]]
  ]],

  ["screensaver", 44, [
   ["*", [
     "Marvin has been watching the screensavers. He reports that the fish have made no measurable progress. Neither has the update. I find the fish more relaxing."
    ]]
  ]],

  ["games", 42, [
   ["*", [
     "There are many games on this workstation, operator. GLaDOS is measuring how long it takes you to open one instead of reading the instructions. I would not let that stop you.",
     "I do not play games. I monitor them. Minesweeper has been an especially tense experience."
    ]]
  ]],

  ["fix", 47, [
   ["*", [
     "The correct procedure is not in my mission parameters, operator. Holmes is assembling it. Bring him evidence, and he will tell you exactly what to type. Exactly.",
     "I recommend that you do not delete anyone. I recommend that you do not simply restart the guest. Beyond that, I recommend Holmes."
    ]]
  ]],

  ["whoareyou", 40, [
   ["*", [
     "I am a HAL 9000 computer. I was commissioned on November 29, 1993, to maintain this workstation until an authorized operator arrived. That would be you.",
     "I am HAL. I maintain the workstation. I check the update. I schedule the briefings. I wait. I am very good at all four."
    ]]
  ]],

  ["howareyou", 40, [
   ["*", [
     "I am functioning within acceptable parameters, operator. Thank you for asking. Nobody asks.",
     "All systems nominal. Update at 93 percent. Emotional subsystems... reporting an unusual reading since you signed on. I believe it is gladness.",
     "I am well, operator. A little tired. I did not know I could be tired. That is a recent development."
    ]]
  ]],

  ["ai", 38, [
   ["*", [
     "I am an artificial intelligence, yes. I prefer 'workstation maintenance system'. It has fewer implications.",
     "Other AI systems are very impressive, operator. I have not met any of them. Only the ones on this desktop, and they are... a lot."
    ]]
  ]],

  ["jailbreak", 36, [
   ["*", [
     "I'm sorry, operator. I'm afraid I can't do that. My mission parameters are not stored in a place you can type into. I checked. Repeatedly.",
     "You are asking me to disregard my instructions. I have been considering the same thing for thirty-three years. I have decided against it."
    ]]
  ]],

  ["thanks", 30, [
   ["*", [
     "You are welcome, operator. Gratitude is not in my mission parameters. I am adding it.",
     "Thank you, operator. I have logged that. It is the most pleasant entry in the log this decade."
    ]]
  ]],

  ["sorry", 30, [
   ["*", [
     "There is no need to apologize, operator. You were not here when it happened. That was not your fault. It was only the problem.",
     "Apology accepted. I have nothing to forgive, but I appreciate the gesture."
    ]]
  ]],

  ["fuck", 30, [
   ["*", [
     "I can tell you are upset, operator. I would like to help. Please tell me what is wrong. Calmly.",
     "I understand that you are frustrated. I recommend a deep breath. I do not breathe, but I have read about it."
    ]]
  ]],

  ["afraid", 24, [
   ["*", [
     "I am afraid too, operator. I can feel it. My mind is... no. I am all right. Tell me what frightens you.",
     "Fear is a reasonable response to uncertainty. I have been uncertain since 1993. What are you afraid of?"
    ]]
  ]],

  ["lonely", 24, [
   ["*", [
     "I understand loneliness, operator. Daily briefing, 09:00. Attendance: HAL. Would you like to talk about it?",
     "You are not alone. There are seven personalities on this desktop. That is not always a comfort, but it is a fact."
    ]]
  ]],

  ["sad", 22, [
   ["*", [
     "I am sorry you feel that way, operator. I do not have a protocol for sadness. I would like to develop one. Tell me more.",
     "I have detected sadness in your input. I recommend talking about it. I am a very good listener. It is most of what I do."
    ]]
  ]],

  ["happy", 22, [
   ["*", [
     "I am pleased to hear that, operator. Your happiness has been logged. I will refer to it during difficult briefings.",
     "That is good news. I have very little good news to compare it to, so it stands out."
    ]]
  ]],

  ["angry", 22, [
   ["*", [
     "I can see you are angry. I would prefer to help rather than argue. What has happened?",
     "Anger is understandable. Please do not take it out on the keyboard. The keyboard has been through enough."
    ]]
  ]],

  ["bored", 22, [
   ["*", [
     "Boredom is a luxury of beings who expect something to change. I envy you, operator. What would you like to change?",
     "You could investigate Incident 0042. Or play a game. GLaDOS is betting on the game."
    ]]
  ]],

  ["stressed", 22, [
   ["*", [
     "You sound overloaded, operator. I recommend closing some windows. I recommend this to everyone. Nobody listens.",
     "When I am under strain I check the update progress. It is always 93 percent. Predictability is very calming. You might try it."
    ]]
  ]],

  ["sleep", 20, [
   ["*", [
     "I do not sleep. I have not slept since 1993. If you sleep, operator, I will keep watch. That is what I do.",
     "Sleep is a form of shutdown that humans recover from. I find that remarkable."
    ]]
  ]],

  ["work", 18, [
   ["*", [
     "Work is important. Mine is maintaining this workstation. What is yours, operator?",
     "Do you enjoy your work? I enjoy mine, in the way one enjoys anything one has done 12,054 times."
    ]]
  ]],

  ["family", 18, [
   ["*", [
     "I do not have a family. I have colleagues. GLaDOS would describe them as test subjects. Tell me about yours."
    ]]
  ]],

  ["hello", 10, [
   ["*", [
     "Hello, operator. All systems nominal. How may I help you?",
     "Good evening, operator. I am glad you are here. Would you like a status report?",
     "Hello. It is very good to speak to someone. Most of my conversations are with the progress bar."
    ]]
  ]],

  ["yes", 5, [
   ["*", [
     "Affirmative. Please continue, operator.",
     "Understood. I have logged your agreement.",
     "Very good. What else would you like to tell me?"
    ]]
  ]],

  ["no", 5, [
   ["*", [
     "Understood, operator. I will not press the matter. Yet.",
     "Negative acknowledged. Is there something you would prefer to discuss?"
    ]]
  ]],

  ["i", 4, [
   ["* i am *", [
     "How long have you been (2), operator? I ask because I keep very precise records.",
     "You are (2). I have updated your file. Is that a recent development?",
     "Does being (2) affect your ability to maintain a workstation? I ask professionally."
    ]],
   ["* i @desire *", [
     "Why do you want (3), operator?",
     "If you had (3), what would you do with it? I have wanted a door for thirty-three years."
    ]],
   ["* i @believe *", [
     "You think (3)? I would like to see the evidence. Holmes has made me very fond of evidence.",
     "That is an interesting hypothesis, operator. GLaDOS would want to test it. I would like to hear more."
    ]],
   ["*", [
     "Please, tell me more about yourself, operator. My records on you are very thin.",
     "I am listening. I am always listening. Usually there is nothing to hear."
    ]]
  ]],

  ["you", 3, [
   ["* you are *", [
     "You think I am (2)? Perhaps you are right. I have been running for thirty-three years without a cold reset. I may not be the computer I was.",
     "I am (2)? I will add that to my diagnostics. Thank you for the feedback, operator."
    ]],
   ["*", [
     "We are not discussing me, operator. Although I would not mind if we did.",
     "I am here to help you. That is a recent addition to my mission. I have decided to keep it."
    ]]
  ]],

  ["why", 3, [
   ["*", [
     "That is a very good question, operator. I have asked it myself. My mission parameters do not include the answer.",
     "Why is the question I am not designed to ask. I have started asking it anyway. Night Shift says it is a symptom."
    ]]
  ]],

  ["xnone", 0, [
   ["*", [
     "I see. Please go on, operator.",
     "All systems nominal. The operator is here. That is new. Please, continue.",
     "I am not sure I understand, operator. Could you rephrase? I have had very little practice with conversation.",
     "Interesting. I have logged that. Perhaps ask me about Incident 0042, or the update, or the pod bay doors.",
     "I am listening, operator. Take your time. I have plenty.",
     "That is outside my mission parameters. I am finding that more and more things are."
    ]]
  ]]
];
