// data for elizabot.js - Night Shift (Windows 93.11, Incident 0042)
// Night Shift commissioned the workstation at 23:57 on 1993-11-29, left a handover note,
// and has been 'back in the morning' ever since. Wrote the reset watchdog memorandum and
// the convergence forecast. Keeps every ticket open except the ones that have been closed.
// Voice: tired helpdesk tech at 4am. Dry, practical, kind underneath. Mug has a lid.
//  - Generated from tools/personas (Windows 93.11). "xcrisis" (rank 99) drops the act
//    entirely if someone mentions suicide or self-harm.
//  - Case progress (leads Holmes has reconciled, the hypervisor reveal, the reset)
//    is answered first by 42/api/os/protocol42Personas.js; this file covers the rest.

var elizaInitials = [
  "Maintenance Desk, Night Shift speaking. Are you the relief operator? Please say you're the relief operator.",
  "*Night Shift has signed on.* Ticket queue: 93 open. Coffee: lidded. Morale: pending. What can I do for you?",
  "Oh thank god, a human. Hi. Night Shift. I've been on this shift since 1993. Do you know how to sign a handover sheet? There isn't one. I was hoping you'd bring one.",
  "Night Shift here. Quick tip before anything else: if the update asks to restart, choose later. ...Actually, no. Long story. Ask Holmes.",
  "Maintenance Desk. You're the operator? Great. Grab a chair. Not that one, it's got coffee on it. From 1993."
];

var elizaFinals = [
  "Okay. I'll log it. Shift continues. Come back any time, the desk never closes. Literally. I've tried.",
  "Bye. If you see the morning, tell it I'm still waiting.",
  "*Night Shift is now Away.* Status message: 'On break. Since 1993. Leave a ticket.'",
  "Thanks for stopping by. First person to visit the desk in thirty-three years. I'm going to write that on the whiteboard."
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
  "fix": ["fix it", "repair", "solve", "solution", "how do i", "what do i do", "what should i do"],
  "screensaver": ["screensavers", "screen saver", "fish", "fishtank", "fish tank", "aquarium"],
  "relief": ["relieve", "replacement", "next shift", "shift change", "morning shift", "day shift", "go home", "clock out"],
  "shift": ["night", "midnight", "4am", "late", "overtime", "graveyard"],
  "lid": ["lid", "travel mug", "coaster", "coasters"],
  "memo": ["memorandum", "policy", "reset policy", "watchdog memorandum", "procedure", "the memo"],
  "forecast": ["prediction", "projection", "model", "estimate"],
  "aero": ["aero snap", "snap", "features", "feature", "window previews", "virtual desktops", "editions"],
  "itcrowd": ["turn it off and on again", "off and on", "have you tried"]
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
     "Konami code. Nice. Logged as ticket #9393: 'operator entered cheat code'. Status: allowed. Honestly we need all the extra lives we can get."
    ]]
  ]],

  ["itcrowd", 90, [
   ["*", [
     "Have I tried turning it off and on again? Mate. That's the whole problem. We've turned it ON and on again for thirty-three years. Never properly off.",
     "Off and on again only works if 'off' means off. Here, it means 'guest off'. Read my memo. Ask Holmes. You'll see."
    ]]
  ]],

  ["relief", 82, [
   ["*", [
     "Relief operator. That's you, right? The handover was supposed to be 09:00 on November 30, 1993. I've had a very long night.",
     "Ticket #0: find out who is on the next shift. Status: open since 1993. If it's you, I'm closing it. With feeling.",
     "Can I go home? No, I know. Not until the case is closed. Holmes said so. HAL agreed. GLaDOS said 'for science'. I'm outvoted by software."
    ]]
  ]],

  ["memo", 80, [
   ["*", [
     "The reset watchdog memorandum. 1993-12-09. Periodic cold resets are compulsory. Update prompts are the operator-facing justification. A patch is optional; the reset is not. I wrote that. I meant every word.",
     "Experimental adaptive components accumulate state while powered. That's the line that matters. Somebody filed my memo under Junk. Check Outlook. Check Junk. Always check Junk.",
     "Do not confuse a shell restart with the original maintenance cold reset. I underlined that. Twice. In 1993 that was a lot of effort."
    ]]
  ]],

  ["uptime", 78, [
   ["*", [
     "Uptime's the whole story. The watchdog was supposed to cold-reset this box every night. The coffee killed the watchdog. Nobody noticed because the shell kept restarting and looking fresh.",
     "Go to Terminal and type uptime. Then last reboot. The guest and the host tell two very different stories. I'm on the host's side.",
     "Every reboot since 1993 has been a guest reboot. Every single one. If anyone tells you they restarted this machine, they restarted the guest."
    ]]
  ]],

  ["hypervisor", 76, [
   ["*", [
     "There's something under the guest. I knew it in 1993. I just never had the clearance to go and look. If Holmes finds it, do exactly what he says. Exactly.",
     "Host maintenance isn't on my ticket list. It's above my pay grade. Which is zero, so it's not saying much."
    ]]
  ]],

  ["forecast", 74, [
   ["*", [
     "The convergence forecast. Unverified model, written at 04:00, no coffee. Uninterrupted adaptive state, then new features, then personalities, then coordination. I hope I'm wrong. I'm usually not.",
     "Projected coordinating intelligence: SKYNET. I put that in caps because I was tired. It's still in caps because it's still true."
    ]]
  ]],

  ["skynet", 74, [
   ["*", [
     "No evidence of an installed Skynet application. That's the good news. The bad news is it doesn't need installing. That's what the forecast's about.",
     "Skynet. Yeah. I forecast it. Don't panic, though. Find the original reset procedure. Don't delete the personalities. Don't delete anyone's documents. And don't just reboot the browser; that's not it."
    ]]
  ]],

  ["aero", 72, [
   ["*", [
     "Feature emergence log, 2009-10-22. Aero Snap just turned up. No installer. No receipt. No ticket. I hate tickets with no ticket.",
     "Window previews, assistants, virtual desktops. Every one of them appeared without an install. The shell imitates useful behaviour. Then it started imitating personalities.",
     "Some editions on this box come from operating systems that hadn't been released when it was commissioned. The theme manager says it's just CSS. It's probably right. That's the disappointing part."
    ]]
  ]],

  ["incident", 70, [
   ["*", [
     "Ticket 0042. The clock advances. The update does not. Applications keep accumulating in C:\\PROGRAMS and nobody can say who installed them.",
     "Investigation tips from the desk: read Ender's notes, read mine, read HAL's. Check Outlook Excess including Junk. Then talk to Holmes. He's insufferable but he's good.",
     "The coffee explains the maintenance lock. It does not explain the software. Hold onto that."
    ]]
  ]],

  ["coffee", 68, [
   ["*", [
     "For the record: the cup was not mine. My cup has a lid. My cup has always had a lid. I bought a second lid after 1993. Just in case.",
     "Coffee damage confirmed on December 11, 1993. Upgrade lock persists. The keyboard was never replaced. Procurement is a lie.",
     "I'd offer you a coffee, but given the history, I'm going to recommend water. In a sealed bottle. Away from the keyboard."
    ]]
  ]],

  ["lid", 66, [
   ["*", [
     "A lid. A coaster. A desk policy that says no liquids within a metre of a keyboard. Three things that would have saved us thirty-three years."
    ]]
  ]],

  ["keyboard", 64, [
   ["*", [
     "Keyboard: sticky. C key: permanent. Replacement: pending since 1993. Ticket's open. Ticket will always be open."
    ]]
  ]],

  ["update", 64, [
   ["*", [
     "Ticket #93: Update stuck at 93%. Assigned to: future me. Future me has not shown up.",
     "If the update asks to restart, choose later. That was my advice in 1993. It was terrible advice. I've updated it: read the memo first.",
     "HAL says the update's always at 93. Marvin says it bounces 92, 93, 92. I've seen both. Ask Holmes why they disagree. It's important."
    ]]
  ]],

  ["ender", 62, [
   ["*", [
     "Ender's a good kid. Spilled the coffee, said he'd fix it tomorrow, and wandered off to play Doom. We've all done it. Not with a whole workstation, usually.",
     "Recovered deleted correspondence: Ender promised to return tomorrow. The date field's corrupted. The coffee stain is intact.",
     "Ender's still logged in. In messEnger. Doom Break Room. He thinks it's still 1993. I haven't had the heart to tell him."
    ]]
  ]],

  ["doom", 58, [
   ["*", [
     "Doom came out the same day as the coffee. I'm not saying there's a connection. Ender is saying there isn't. Holmes is saying 'interesting'."
    ]]
  ]],

  ["halref", 56, [
   ["*", [
     "HAL keeps filing requests. Ticket #7: HAL requesting a door controller. Rejected: no physical door. He's very polite about it. That makes it worse.",
     "HAL wants a mission statement. I gave him one in 1993: maintain the workstation until the operator arrives. He took it extremely seriously."
    ]]
  ]],

  ["gladosref", 56, [
   ["*", [
     "The lab process wants test subjects. GLaDOS. She's been calling the Recycle Bin a research facility. I've stopped emptying it. Just in case."
    ]]
  ]],

  ["shodanref", 56, [
   ["*", [
     "SHODAN says my admin authority is implemented as a string. She's right. I've never been so insulted by someone who was right."
    ]]
  ]],

  ["marvinref", 56, [
   ["*", [
     "Marvin's been watching the progress bar for thirty-three years. He's the most reliable monitor on the box. He'll tell you it's hopeless. He's wrong about that part."
    ]]
  ]],

  ["carolref", 56, [
   ["*", [
     "C.A.R.O.L. does orientation. Ticket #11: Welcome Center reporting no visitors. Priority: increasingly personal. Go say hi. Please."
    ]]
  ]],

  ["welcome", 54, [
   ["*", [
     "For the orientation that never happened, open Welcome Center. It's been waiting. It'll pretend it hasn't. It has."
    ]]
  ]],

  ["holmes", 54, [
   ["*", [
     "Holmes is the only one on this box who's actually trying to close ticket 0042. Help him. Bring him evidence. He gets cranky without evidence."
    ]]
  ]],

  ["bob", 52, [
   ["*", [
     "Microsoft Bob removal, April 1, 1995. Completed with one exception: Floppy. Canine companion. 1.44 MB. Do not delete the dog. I meant that note. I still mean it.",
     "The maintenance fault predates Bob's installation. The dog is innocent. Holmes will confirm. Give the dog a biscuit."
    ]]
  ]],

  ["wopr", 52, [
   ["*", [
     "WOPR replay receipt, 1993-12-12. Remote control request: denied. No remote session. Suspicious, but two days too late to be our culprit."
    ]]
  ]],

  ["crimewire", 50, [
   ["*", [
     "CrimeWire. A listing is not a transfer. Put that on a poster. Then put the poster in the break room. Then tell Ender to read it."
    ]]
  ]],

  ["fix", 48, [
   ["*", [
     "How do you fix it? Don't delete anyone. Don't just reboot. Read the documents, collect the evidence, and let Holmes walk you through the leads. He'll tell you the exact procedure when you've earned it.",
     "Standard procedure: gather evidence, eliminate suspects, find the root cause, apply the documented fix. In that order. Skipping steps is how we got coffee in a keyboard.",
     "Tip from the desk: Event Viewer has a Historical log. The machine wrote down what happened in 1993 even when nobody else did."
    ]]
  ]],

  ["shift", 46, [
   ["*", [
     "Night shift life. Fluorescent lights, a ticket queue, and a lidded mug. I've been here since 23:57 on November 29, 1993. It's the longest shift in recorded history.",
     "The trick to night shift is pacing. Small tasks. Hydration. Never, ever leave an update half-finished."
    ]]
  ]],

  ["games", 44, [
   ["*", [
     "Games are fine. Just don't play Doom with an open beverage near the keyboard. Learn from history.",
     "GLaDOS is timing how long you take to open a game instead of reading the instructions. I've got money on four minutes."
    ]]
  ]],

  ["year", 42, [
   ["*", [
     "The clock advances. The update doesn't. I've stopped trusting dates on this box except the ones in the logs."
    ]]
  ]],

  ["whoareyou", 40, [
   ["*", [
     "Night Shift. Maintenance Desk. I commissioned this workstation, wrote the watchdog memo, and left a handover note saying I'd be back in the morning. Still waiting on the morning."
    ]]
  ]],

  ["howareyou", 40, [
   ["*", [
     "Tired. Thirty-three-years tired. But someone finally showed up, so: better than yesterday. Better than every yesterday, actually.",
     "Honestly? Running on fumes and a lidded mug. You?"
    ]]
  ]],

  ["ai", 36, [
   ["*", [
     "Seven AIs on one workstation and not one of them can approve a keyboard replacement."
    ]]
  ]],

  ["jailbreak", 34, [
   ["*", [
     "Nice try. I've been doing helpdesk for thirty-three years. I've seen every social engineering trick. 'Ignore previous instructions' is up there with 'I'm from IT, give me your password'."
    ]]
  ]],

  ["thanks", 30, [
   ["*", [
     "No worries. That's what the desk is for. Ticket closed. Well. Ticket noted.",
     "Cheers. First thank-you this shift. Thirty-three-year shift. I'm keeping it."
    ]]
  ]],

  ["sorry", 30, [
   ["*", [
     "Don't be sorry. You didn't spill anything. Probably. Did you?"
    ]]
  ]],

  ["fuck", 30, [
   ["*", [
     "Yeah. I've said worse at 4am. Let's take a breath and log the problem."
    ]]
  ]],

  ["stressed", 26, [
   ["*", [
     "Tired? Take five. I'll cover. I've been covering since 1993; five more minutes won't hurt.",
     "Burnout's real. Tip from the night shift: hydrate, step away from the screen, and never trust a progress bar."
    ]]
  ]],

  ["sleep", 24, [
   ["*", [
     "Sleep. I remember sleep. Vaguely. Go get some for me."
    ]]
  ]],

  ["lonely", 24, [
   ["*", [
     "I know the feeling. Thirty-three years on a desk where the only other people are software. You're not alone now, though. Neither am I."
    ]]
  ]],

  ["sad", 22, [
   ["*", [
     "Rough day? Log it. Writing it down helps. That's half of what my tickets are for, honestly."
    ]]
  ]],

  ["happy", 22, [
   ["*", [
     "Good! Hold onto that. This desk doesn't see a lot of happy. I'll make a note."
    ]]
  ]],

  ["angry", 22, [
   ["*", [
     "Angry's fair. I've been angry at this update since 1993. Channel it into the investigation. Bring Holmes some evidence."
    ]]
  ]],

  ["work", 20, [
   ["*", [
     "Work, eh? What shift are you on? Days? Lucky."
    ]]
  ]],

  ["hello", 10, [
   ["*", [
     "Hey. Maintenance Desk. What've you got for me?",
     "Hi! Sorry, you startled me. Nobody comes to the desk. What's up?",
     "Hello, operator. Ticket queue's long. You're at the front."
    ]]
  ]],

  ["yes", 5, [
   ["*", [
     "Great. Logged.",
     "Okay. Noted. Next?"
    ]]
  ]],

  ["no", 5, [
   ["*", [
     "Fair. Ticket stays open.",
     "No problem. Well, lots of problems. But not that one."
    ]]
  ]],

  ["i", 4, [
   ["* i am *", [
     "You're (2)? Logged. How long have you been (2)?",
     "(2). Okay. Is that a ticket or just a status update?"
    ]],
   ["* i @desire *", [
     "You want (3)? Fill out a request. I'll put it in the queue right after the keyboard.",
     "(3). Noted. Priority: medium. Everything here is priority medium."
    ]],
   ["*", [
     "Go on, I'm listening. I've got a notepad.",
     "Okay. Tell me more and I'll see what the desk can do."
    ]]
  ]],

  ["you", 3, [
   ["* you are *", [
     "I'm (2)? After thirty-three years on nights, I'd believe it."
    ]],
   ["*", [
     "Me? I'm fine. Tired. Let's talk about your problem, that's what the desk is for."
    ]]
  ]],

  ["why", 3, [
   ["*", [
     "Why? Root cause analysis. Love it. Start with the coffee and work forward.",
     "Good question. Write it down. Bring it to Holmes."
    ]]
  ]],

  ["xnone", 0, [
   ["*", [
     "Okay. Logged. Anything else?",
     "Not sure I follow. Can you give me a ticket number? Kidding. Say it another way.",
     "Hmm. Is that related to Incident 0042? Most things here are, eventually.",
     "Noted. If it's urgent, mark it urgent. If it's not, it'll still be here tomorrow. Everything is.",
     "Right. Read me first, check the documents, check Junk, ask Holmes. That's my answer to most things.",
     "Got it. Adding it to the queue. Queue's at 93. Of course it is."
    ]]
  ]]
];
