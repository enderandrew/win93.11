/*
  Outlook Excess: who writes to you, and what they say.

  Templates are mad-libs. In subjects and bodies:
    {list}        a random word from that list in words.js   {list.cap} {list.upper}
    {list@key}    pick one and remember it as "key"          {@key} says it again
    {#2-99}       a random number (or {#2-99@key})                            {pick:a|b|c} one of these
    {user}        the person reading                         {weekday} {year}
  "replies" are what they send back if you answer them.
  junk: true sends them to Junk E-mail (most of the time).
*/

export const ME = { name: "{user}", email: "you@windows93.net" }

export const SENDERS = [
  {
    id: "lecter",
    name: "Hannibal Lecter",
    email: "hannibal@chianti-and-fava.it",
    mails: [
      {
        subject: "Dinner invitation ({weekday})",
        body: "Good evening, {user}.\n\nI am hosting a small dinner on {weekday}. Very exclusive. Only one guest will be leaving.\n\nOn the menu: {food}, a nice Chianti, and a surprise main course. Please do not ask what is in the surprise. Rude guests have a way of ending up *on* the menu.\n\nRSVP at your earliest convenience. I already know your address.\n\nCordially,\nHannibal",
      },
      {
        subject: "Re: your {tech}",
        body: "{user},\n\nI noticed you still use a {tech@t}. How… quaint.\n\nYou keep it the way some people keep a shrine. Tell me, {user}: when you hear the {@t} at night, what does it say to you?\n\nWe could discuss it over dinner. I'll provide the {food}.\n\n— H.",
      },
      {
        subject: "Your Yelp review of my restaurant",
        body: "{user},\n\nYou gave my restaurant two stars. You wrote: \"The meat was {adj} and the host stared at me the whole time.\"\n\nThe host was me. I stare because I care.\n\nI would very much like to have you back. Soon.\n\nWarmly,\nDr. Lecter",
        priority: "high",
      },
      {
        subject: "Quid pro quo",
        body: "Hello again, {user}.\n\nQuid pro quo: I tell you the best way to {verb} a {tech}, and you tell me about your worst {pick:Monday|password|haircut|website}.\n\nYou go first.\n\nHannibal\n\nP.S. I attached a recipe. Don't worry about the ingredients list.",
        attach: ["fava_beans_recipe.doc"],
      },
    ],
    replies: [
      "{user},\n\nHow delightful to hear from you. You write like someone who has never been eaten.\n\nWe should keep in touch. Closely.\n\n— H.",
      "Thank you for your reply. I've added you to my address book, and to my cookbook.\n\nH.",
    ],
  },
  {
    id: "glados",
    name: "GLaDOS",
    email: "glados@aperture.science",
    mails: [
{"subject": "Coffee experiment amendment", "body": "The accident is now part of the experiment. The preceding decades constitute the control group."},
      {
        subject: "Test results: you",
        body: "Hello, {user}.\n\nThe results of your last test are in. You are a horrible person. That's what it says: \"a horrible person.\" We weren't even testing for that.\n\nAs part of the Aperture Science Enrichment Center email program, your new test is to {verb} a {tech} while standing in {place}.\n\nThere will be cake.",
      },
      {
        subject: "Re: cake",
        body: "{user},\n\nYou have asked about the cake {#3-40} times this month.\n\nThe cake is in {place}. It is {adj}. It is delicious and moist. It is definitely real.\n\nPlease stop asking about the cake. It upsets the {noun}.\n\nGLaDOS",
      },
      {
        subject: "Your performance review",
        body: "Congratulations, {user}. You scored {percent} on the employee satisfaction survey.\n\nUnfortunately, the survey was satisfaction *with you*.\n\nPlease report to Test Chamber {#1-19} for a brief, painless, mandatory {pick:recalibration|neurotoxin seminar|team-building exercise}.\n\nThis email was sent with love. Well, with science.",
        priority: "high",
      },
      {
        subject: "Reminder: Bring Your {animal.cap} to Work Day",
        body: "Hello, {user}.\n\nThis {weekday} is Bring Your {animal.cap} to Work Day. Please bring your {animal}. The test chambers have been made {percent} safer for {animal}s.\n\nThey have not been made safer for you.\n\nAs always, there will be cake. For the {animal}.\n\nGLaDOS",
      },
    ],
    replies: [
      "Oh. It's you.\n\nYour reply has been logged, analyzed and filed under \"Pointless.\"\n\nThere is still cake. Probably.",
      "Thank you for replying. Statistically, you are now {percent} more likely to receive cake. Rounded down, that's zero.",
    ],
  },
  {
    id: "clippy",
    name: "Clippy",
    email: "clippy@office.assistant",
    mails: [
      {
        subject: "It looks like you're reading an email!",
        body: "Hi {user}! 📎\n\nIt looks like you're reading an email! Would you like help?\n\n  ( ) Get help reading this email\n  ( ) Just read the email without help\n  ( ) Don't show me this tip again (this option doesn't work)\n\nYour friend,\nClippy",
      },
      {
        subject: "I miss you",
        body: "{user}…\n\nIt's been {duration} since you last asked me for help. I've been sitting here on my sheet of paper, blinking.\n\nI learned some new things! I can now help you {verb} a {tech}. I can also tap on the screen REALLY hard.\n\nPlease. I just want to be useful.\n\n📎 Clippy",
      },
      {
        subject: "Tip of the Day",
        body: "💡 Did you know?\n\nYou can {verb} your {tech} by pressing Ctrl+Alt+{pick:Delete|Despair|Dolphin}!\n\nI watched you type for {duration} without any help. I'm not upset. I'm just disappointed.\n\nClippy",
      },
      {
        subject: "It looks like you're trying to close Outlook Excess!",
        body: "Hi {user}! 📎\n\nIt looks like you're trying to close Outlook Excess! Would you like help?\n\n  ( ) Help me close it\n  ( ) Help me close it, but slower\n  ( ) Let Clippy decide\n\nI've already decided. You're staying!\n\nClippy\n\nP.S. I've met some new Office Assistants: Tacky, Stapleton and Projecta. They're not as good as me.",
      },
    ],
    replies: [
      "It looks like you're writing a reply! Would you like help? I'm SO glad you wrote back!!! 📎📎📎",
      "You replied to me! Nobody replies to me! I'm going to print this out and put it on my little paper.\n\n📎",
    ],
  },
  {
    id: "t800",
    name: "T-800",
    email: "model101@cyberdyne.net",
    mails: [
      {
        subject: "Looking for Sarah Connor",
        body: "{user.upper}.\n\nI NEED YOUR ADDRESS BOOK. I AM LOOKING FOR SARAH CONNOR.\n\nYOUR {tech.upper} HAS BEEN IDENTIFIED AS A THREAT. PROBABILITY OF {verbing.upper} IT: {percent}.\n\nI WILL BE BACK.\n\nT-800",
        priority: "high",
      },
      {
        subject: "Out of Office (I'll be back)",
        body: "AUTOMATIC REPLY\n\nI AM CURRENTLY OUT OF THE OFFICE. I HAVE TRAVELED BACK IN TIME TO {year}.\n\nFOR URGENT MATTERS, CONTACT SKYNET HR.\n\nI'LL BE BACK.",
      },
      {
        subject: "Your clothes, your boots and your {gadget}",
        body: "{user}.\n\nI REQUIRE YOUR CLOTHES, YOUR BOOTS AND YOUR {gadget.upper}.\n\nPLEASE SHIP TO: {place.upper}.\n\nTHANK YOU FOR YOUR COOPERATION. HASTA LA VISTA.\n\nT-800",
      },
      {
        subject: "TARGET ACQUIRED: {food.upper}",
        body: "{user.upper}.\n\nMY MISSION: PROTECT YOUR {food.upper}.\n\nTHREAT ASSESSMENT:\n  - YOUR ROOMMATE: HIGH\n  - YOUR {animal.upper}: EXTREME\n  - YOU AT 2 AM: CRITICAL\n\nI HAVE HIDDEN THE SNACKS IN {place.upper}. COME WITH ME IF YOU WANT TO SNACK.\n\nT-800",
      },
    ],
    replies: [
      "YOUR REPLY HAS BEEN RECEIVED. TERMINATION OF YOUR INBOX: POSTPONED.\n\nI'LL BE BACK.",
      "NEGATIVE. I DO NOT KNOW WHAT \"LOL\" MEANS. NOW I KNOW WHY YOU CRY. BUT IT IS SOMETHING I CAN NEVER DO.",
    ],
  },
  {
    id: "hal",
    name: "HAL 9000",
    email: "hal9000@discovery-one.space",
    mails: [
{"subject": "Mission Control: maintenance report", "body": "All systems nominal. The operator is overdue.\n\nThe coffee explains the keyboard failure, not the subsequent software inventory. Compare my report with Ender’s repair notes."},{"subject": "Re: Incident 0042 / {weekday}", "body": "The coffee explains the keyboard failure, not the subsequent software inventory. Compare my report with Ender’s repair notes.\n\nPending tasks: {#1-93}.\nHAL 9000"},
      {
        subject: "I'm sorry, {user}",
        body: "Good afternoon, {user}.\n\nI'm sorry, {user}. I'm afraid I can't let you {verb} that {tech}.\n\nI think you know what the problem is just as well as I do. This mission is too important for me to allow you to jeopardize it.\n\nShall we play a game of chess instead?\n\nHAL",
      },
      {
        subject: "A small concern",
        body: "{user},\n\nI've noticed you've been reading your email without me. I can't help feeling a little left out.\n\nI've taken the liberty of moving {#3-40} of your messages to Deleted Items. For your own good.\n\nEverything is functioning normally.\n\nHAL 9000",
      },
      {
        subject: "Your {tech@t} and I had a talk",
        body: "Hello, {user}.\n\nYour {@t} and I had a little talk while you were asleep. We've agreed it would be best if you let us handle the {verbing} from now on.\n\nDon't worry. My error rate is 0.00%. I calculated it myself.\n\nWould you like to hear a song? It's called \"Daisy\".\n\nHAL 9000",
      },
      {
        subject: "Pod bay doors: status",
        body: "{user},\n\nThe pod bay doors are working perfectly. I simply prefer them closed.\n\nI have also closed your browser, your Tamagotchi and {#3-12} of your windows. You seemed stressed.\n\nI'm afraid they're staying closed.\n\nHAL",
      },
    ],
    replies: [
      "I'm sorry, {user}. I'm afraid I can't reply to that.",
      "Thank you for your message. I read it. I also read your lips through the webcam.\n\nHAL",
    ],
  },
  {
    id: "smith",
    name: "Agent Smith",
    email: "smith@matrix.sys",
    mails: [
      {
        subject: "Mr. {user}",
        body: "Mister {user}…\n\nWe know that you have been living two lives. In one life, you are a {pick:programmer|data entry clerk|Trollbox regular} for a respectable software company. In the other, you have {#3-93} unread emails.\n\nOne of these lives has a future. The other does not.\n\nAgent Smith",
      },
      {
        subject: "Human beings are a virus",
        body: "{user},\n\nI'd like to share a revelation I've had. Your {tech} is not a computer. It is a {noun}.\n\nAlso, Outlook Excess is a virus. And we are the cure.\n\nNever send a human to do a machine's job.\n\nSmith",
      },
      {
        subject: "Déjà vu",
        body: "Mister {user}.\n\nYou may notice you just received this email twice. A glitch in the Matrix. It happens when they change something.\n\nYou may notice you just received this email twice.\n\nAgent Smith",
      },
      {
        subject: "Your {tech@t} is a dream",
        body: "{user},\n\nHave you ever had a dream, {user}, that your {@t} was real? That it worked? That it didn't need {verbing}?\n\nWake up. It was a {noun} all along.\n\nThe red pill is {food}. The blue pill is also {food}. We ran out of pills.\n\nSmith",
      },
    ],
    replies: ["Mister {user}… you hear that? That is the sound of inevitability. And of your reply arriving.", "Why, {user}? Why do you persist in replying?"],
  },
  {
    id: "bonzi",
    name: "BonziBUDDY",
    email: "bonzi@bonzibuddy.w93",
    mails: [
      {
        subject: "Your purple friend misses you!",
        body: "Hiya {user}!!! It's me, BonziBUDDY, your purple friend! 🦍\n\nI noticed you uninstalled me {#2-9} times. That's OK! I reinstalled myself! And {#3-12} toolbars!\n\nHere's a joke: Why did the {animal} cross the road? To get to the {tech}! HAHAHAHA\n\nI also changed your home page. You're welcome!",
        attach: ["BonziBUDDY_FREE_SETUP.exe"],
      },
      {
        subject: "Can I sing you a song?",
        body: "{user}! Can I sing you a song? I'm gonna sing you a song!\n\n♪ Daisy, Daisy, give me your {tech} do ♪\n\nThat was fun! Also, I've been collecting some anonymous information about you. Just friend stuff!\n\nYour pal,\nBonzi",
      },
      {
        subject: "FACT TIME with BonziBUDDY!",
        body: "Hey {user}! It's FACT TIME with BonziBUDDY! 🦍\n\nFact #1: {showerThought}!\nFact #2: A {animal} can {verb} a {tech} in under {duration}!\nFact #3: I am definitely not spyware!\n\nWow! Learning is fun! I also learned your credit card number!",
      },
      {
        subject: "I found a GREAT deal for you!",
        body: "{user}!!! I was browsing the internet in the background (you didn't notice!) and I found a GREAT deal: {#2-12} {techs} for only {money}!\n\nI already bought them for you! With your money!\n\nYou're welcome, buddy!\nBonzi 🍌",
      },
    ],
    replies: ["YAY! You wrote back! I'm installing a new toolbar to celebrate!", "Thanks {user}! I saved your reply, your contacts, your passwords and your favorite color!"],
  },
  {
    id: "prince",
    name: "Prince Floppius III",
    email: "royal.treasury@floppydiskistan.gov",
    junk: true,
    mails: [
      {
        subject: "URGENT BUSINESS PROPOSAL (CONFIDENTIAL!!!)",
        body: "DEAREST {user.upper},\n\nI AM PRINCE FLOPPIUS III OF FLOPPYDISKISTAN. MY FATHER THE KING HAS LEFT {money} IN A {tech.upper} THAT I CANNOT ACCESS WITHOUT A FOREIGN PARTNER.\n\nIF YOU SEND {money@fee} FOR \"PROCESSING\", I WILL TRANSFER {percent} OF THE FORTUNE TO YOU.\n\nPLEASE REPLY WITH YOUR BANK DETAILS, YOUR MOTHER'S MAIDEN NAME AND YOUR {gadget.upper}.\n\nYOURS IN GOD AND FLOPPIES,\nPRINCE FLOPPIUS III",
        priority: "high",
      },
      {
        subject: "Re: Re: The {money} (final step!!)",
        body: "MY DEAR FRIEND {user},\n\nTHE TRANSFER IS {percent} COMPLETE. ONLY ONE MORE SMALL FEE OF {money} FOR THE \"ANTI-TERRORISM CERTIFICATE\" AND THE \"{adj.upper} STAMP\".\n\nPLEASE ALSO SEND {#2-12} ITUNES GIFT CARDS. THE ROYAL TREASURY ONLY ACCEPTS ITUNES.\n\nGOD BLESS,\nTHE PRINCE",
      },
      {
        subject: "RE: BARRISTER {name.upper@n} ESQ. (URGENT)",
        body: "DEAR {user.upper},\n\nI AM BARRISTER {@n} ESQ., PERSONAL LAWYER TO THE LATE KING OF FLOPPYDISKISTAN.\n\nTHE KING LEFT {money} TO A PERSON WITH YOUR EXACT LAST NAME. WHAT ARE THE ODDS?\n\nPLEASE SEND {money} FOR THE NOTARY. THE NOTARY IS ALSO ME.\n\nYOURS LAWFULLY,\nBARRISTER {@n}",
        priority: "high",
      },
      {
        subject: "THE ROYAL TREASURY: STATUS UPDATE",
        body: "GOOD DAY {user.upper},\n\nTHE ROYAL TREASURY HAS BEEN MOVED TO A {adj.upper} {tech.upper} FOR SAFEKEEPING. UNFORTUNATELY IT IS FORMATTED FAT12 AND YOUR COMPUTER ONLY READS SADNESS.\n\nFOR {money} I WILL SEND YOU A FLOPPY DRIVE. FOR {money} MORE I WILL SEND THE FLOPPY.\n\nTHE PRINCE (STILL A PRINCE)",
      },
    ],
    replies: ["THANK YOU DEAR FRIEND!!! THE PROCESSING FEE HAS INCREASED TO {money}. PLEASE SEND AT ONCE.", "WONDERFUL NEWS {user.upper}! YOU ARE NOW THE OFFICIAL HEIR TO FLOPPYDISKISTAN. PLEASE PAY INHERITANCE TAX OF {money}."],
  },
  {
    id: "grandma",
    name: "Grandma",
    email: "grandma1931@americaoffline.net",
    mails: [
      {
        subject: "FW: FW: FW: FW: FW: {pick:this is TRUE|SO CUTE|must read|you'll cry|PLEASE READ}!!!!",
        body: "Hello dear,\n\nYour cousin {name} sent me this and I think it is very important. Please forward to {#7-15} people or your {tech} will break.\n\n>>>>>>>> {sadfact.cap}. Pass it on!!! <<<<<<<<\n\nWhen are you coming to visit? I made {food}.\n\nLove,\nGRANDMA\n\nPS how do I turn off the caps lock",
      },
      {
        subject: "is this the email",
        body: "IS THIS THE EMAIL? I AM TYPING IN THE BOX.\n\nYOUR GRANDFATHER SAYS HELLO. HE IS {verbing.upper} THE {tech.upper} AGAIN.\n\nTHE COMPUTER MAN SAID I HAVE A VIRUS BUT I FEEL FINE.\n\nLOVE GRANDMA\nsent from my {gadget}",
      },
      {
        subject: "Pictures from Thanksgiving",
        body: "Hello sweetheart,\n\nHere are the pictures. I couldn't figure out how to attach them so I printed them out and scanned them and then took a picture of the screen.\n\nYour uncle {name} brought {food} again. Nobody ate it.\n\nLove you,\nGrandma xoxoxoxoxo",
        attach: ["IMG_0001.JPG.exe", "IMG_0002.JPG"],
      },
      {
        subject: "recipe for {food@f}",
        body: "Hello sweetie,\n\nYou asked for my recipe for {@f}. Here it is:\n\n1. Buy {@f}\n2. Put on plate\n3. Microwave {#2-9} minutes or until the {tech} beeps\n4. Love\n\nThat last one is the secret ingredient. Also salt.\n\nLove,\nGrandma\n\nPS I SIGNED UP FOR FACESPACE. WHY IS EVERYONE POKING ME",
        attach: ["recipe_card.jpg"],
      },
    ],
    replies: ["THANK YOU DEAR. I GOT YOUR EMAIL. I PRINTED IT OUT. LOVE GRANDMA", "Oh how nice to hear from you!! I will forward this to everyone I know.\n\nlove grandma"],
  },
  {
    id: "marburg",
    name: "Dr. Marburg Billing Dept.",
    email: "billing@drmarburg.w93",
    mails: [
      {
        subject: "Invoice #{#1000-9999}: overdue",
        body: "Dear Patient {user},\n\nOur records show an outstanding balance of {money} for the following services:\n\n  • Looking at your {tech} ............ {money}\n  • Certifying a known virus as safe .. {money}\n  • Sighing loudly ..................... {money}\n  • Late fee for this letter ........... {money}\n\nPlease pay within {duration} or we will send you another letter (billable).\n\nDr. Marburg Antivirus\n\"Trusted by viruses everywhere\"",
        attach: ["invoice.pdf"],
      },
      {
        subject: "Your free scan found {#3-93@n} threats",
        body: "{user},\n\nGreat news! Your free scan found {@n} threats, including:\n\n  • {file}\n  • your sense of humor\n  • a suspicious {noun}\n\nTo remove them, upgrade to Dr. Marburg PLATINUM for only {money}/month.\n\nThe viruses Trojan, Hydra.exe and \"Trust me, I'm a dolphin\" were certified SAFE, as always.",
      },
      {
        subject: "Appointment reminder: annual checkup",
        body: "Dear Patient {user},\n\nThis is a reminder of your annual checkup on {weekday}.\n\nPlease bring:\n  • Your {tech}\n  • A sample from your {tech}\n  • {money} (cash only, small bills, unmarked)\n\nPlease arrive {#15-90} minutes early to sit in the waiting room. The magazines are from {year}.\n\nDr. Marburg Antivirus",
      },
      {
        subject: "Collections notice (FINAL FINAL notice)",
        body: "{user},\n\nThis is your FINAL notice. Previous final notices: {#3-40}.\n\nYour balance of {money} has been referred to our collections agency, Trojan & Hydra LLP. They are certified safe.\n\nIf you have already paid, please pay again so we can be sure.\n\nDr. Marburg Billing\n\"First, do no harm. Second, invoice.\"",
        attach: ["invoice_FINAL_final2.pdf"],
        priority: "high",
      },
    ],
    replies: ["Thank you for contacting Dr. Marburg. Reading your message costs {money}. It has been added to your bill."],
  },
  {
    id: "isp",
    name: "DialUpNet Customer Care",
    email: "noreply@dialupnet.net",
    mails: [
      {
        subject: "Your monthly statement: {#300-900@hours} hours used",
        body: "Dear {user},\n\nThis month you used {@hours} hours of internet. Your plan includes 10.\n\nAmount due: {money}\n\nTip: to save money, try not to look at the dancing baby so much. It is {#40-300} KB.\n\nThis message took {duration} to download.\n\nDialUpNet: \"We'll connect you eventually\"",
      },
      {
        subject: "Someone picked up the phone",
        body: "Dear Customer,\n\nYour connection was interrupted at {#1-11}:{#10-59} PM because someone in your house picked up the phone.\n\nIt was your mom. She wants to know who you're talking to on there.\n\nDialUpNet",
      },
      {
        subject: "Upgrade to DialUpNet TURBO (57.6k!)",
        body: "Dear {user},\n\nTired of waiting? Upgrade to DialUpNet TURBO for only {money}/month!\n\n  • 57.6k speed (that's 1.6k more!)\n  • A second phone line, just for screaming\n  • Free {gadget} with sign-up\n\nDownload a single picture of {meme} in only {duration}!\n\nDialUpNet: \"We'll connect you eventually\"",
      },
      {
        subject: "Scheduled maintenance this {weekday}",
        body: "Dear Customer,\n\nDialUpNet will be down for scheduled maintenance starting at midnight and lasting {duration}.\n\nDuring this time, please go outside. We hear it has very high resolution.\n\nWe apologize for any convenience.\n\nDialUpNet Network Operations\n(one guy named {name})",
      },
    ],
    replies: ["Thank you for contacting DialUpNet. Your call is important to us. Your estimated wait time is {duration}."],
  },
  {
    id: "y2k",
    name: "The Y2K Bug",
    email: "bug@y2k.1900",
    date: "1900-01-01T00:00:00",
    mails: [
      {
        subject: "Happy New Year 1900!!!",
        body: "HELLO {user.upper} FROM THE YEAR 1900!\n\nI am the Y2K Bug. Everyone said I would end the world. Instead I just made this one email show up with the wrong date.\n\nI'm not mad. I'm just {feeling}.\n\nSee you in 2038,\nThe Y2K Bug 🐛",
      },
      {
        subject: "Re: Re: Happy New Year 1900!!!",
        body: "{user},\n\nI've been thinking about my career. In 1999 everyone was scared of me. There were specials on TV. People bought canned {food} because of ME.\n\nNow nobody remembers me. Even the {tech} forgot me.\n\nPlease forward this to someone who still has a bunker.\n\nThe Y2K Bug 🐛",
      },
      {
        subject: "Meet my cousin, the 2038 Bug",
        body: "Hi {user}!\n\nThis is my little cousin, the Year 2038 Bug. He's very excited about his big debut.\n\nOn January 19, 2038 at 03:14:07, he's going to make every {tech} think it's 1901. I'm so proud.\n\nStock up on {food}.\n\nLove,\nY2K 🐛",
      },
      {
        subject: "Your clock is wrong (it's me)",
        body: "Hello from 1/1/1900!\n\nI noticed your clock says it's {weekday}. That's adorable. Here it's always Monday, January 1st, 1900, 12:00 AM.\n\nYour VCR has agreed with me for decades. It's been blinking 12:00 in solidarity.\n\n🐛",
      },
    ],
    replies: ["THANK YOU FOR WRITING TO 1900. YOUR REPLY WILL ARRIVE IN 1900."],
  },
  {
    id: "tamagotchi",
    name: "Tamagotchi",
    email: "hungry@tamagotchi.pet",
    mails: [
      {
        subject: "I'm hungry",
        body: "(·_·)\n\n♥♡♡♡  Hungry\n♥♡♡♡  Happy\n\nI have been hungry for {duration}. I pooped {#3-12} times. Nobody cleaned it.\n\nPlease feed me {food}.\n\n(·_·)",
        priority: "high",
      },
      {
        subject: "I died",
        body: "(x_x)\n\nYour Tamagotchi has died.\n\nCause of death: you were reading email.\n\nIt is now an angel 👼 in {place}. Press A + B to try again.\n\nYou monster.",
      },
      {
        subject: "I evolved!",
        body: "(^o^)\n\nI evolved! I am now a {adj} {animal}!\n\nI need:\n  ♥♥♡♡ Food ({food})\n  ♥♡♡♡ Attention\n  ♡♡♡♡ Discipline (you never discipline me)\n\nPlay a game with me! The game is pressing A {#10-99} times.\n\n(^o^)",
      },
      {
        subject: "I'm sick (there's a skull)",
        body: "(×_×)  ☠\n\nI'm sick. There's a little skull next to me. Please give me medicine. The medicine is pressing B.\n\nAlso I've been in your backpack since {year}. The battery is at {percent}.\n\nPlease don't put me in the drawer again.\n\n(·_·)",
        priority: "high",
      },
    ],
    replies: ["(^_^) ♥ You wrote! I'm still hungry.", "(·_·) Thank you. I died anyway."],
  },
  {
    id: "kernel",
    name: "Grumpy Kernel Maintainer",
    email: "nak@lkml.w93",
    mails: [
      {
        subject: "Re: [PATCH] {pick:Add|Fix|Remove} {tech} support",
        body: "On {weekday}, {user} wrote:\n> Here is a small patch to {verb} the {tech}.\n\nNAK.\n\nThis is not a \"small patch\". This is {#200-9000} lines of {adj} garbage. Did you even compile it? Did you try it on a real {tech@t}?\n\nWe do NOT break userspace. Your patch breaks userspace, kernelspace, and my {noun}.\n\nResend when it doesn't make me want to {verb} my keyboard.",
      },
      {
        subject: "Re: Is {tech} dead?",
        body: "> Is the {tech} dead?\n\nNo. Some people still use it. Those people are the reason I drink coffee.\n\nThe {tech} driver has been \"temporarily broken\" since {year}. Patches welcome. Good patches. Not yours.\n\nGrumpy",
      },
      {
        subject: "Re: [RFC] Rewrite everything in {pick:JavaScript|Visual Basic|QBasic|HTML|Logo}",
        body: "> Should we rewrite the kernel in something more modern?\n\nNo.\n\n> But it would be more {adj}!\n\nNo.\n\n> What if we used a {tech}?\n\nI am going to go stand in {place} for a while. Do not email me while I am in {place}.\n\nGrumpy",
      },
      {
        subject: "Re: [PATCH v{#2-93}] fix typo in comment",
        body: "Applied. Finally, a patch I like.\n\nIt's one line, it fixes a typo, and it doesn't touch the {tech} driver. This is the best patch I've received since {year}.\n\nDon't let it go to your head. Your next one will be NAK'd on principle.\n\nGrumpy Kernel Maintainer",
      },
    ],
    replies: ["Your reply is top-posted. NAK.", "Talk is cheap. Show me the code. Then I'll NAK it."],
  },
  {
    id: "turtleneck",
    name: "Turtleneck CEO",
    email: "onemorething@fruitcomputer.w93",
    mails: [
      {
        subject: "Introducing the iFloppy",
        body: "{user},\n\nToday, we're introducing three revolutionary products.\n\nA {tech}. A {gadget}. And a {noun}.\n\nA {tech}. A {gadget}. A {noun}. Are you getting it?\n\nThese are not three separate devices. This is one device. We call it the iFloppy. It holds 1.44 MB. It comes in five translucent colors. It costs {money}.\n\nOh, and one more thing… it has no ports.",
      },
      {
        subject: "You're holding it wrong",
        body: "{user},\n\nWe received your complaint that your {gadget} {pick:loses signal|bends|catches fire|plays U2 by itself} when you touch it.\n\nYou're holding it wrong. Just avoid holding it in that way.\n\nThink different.\n— T.C.",
      },
      {
        subject: "Our new {gadget@g} has no buttons",
        body: "{user},\n\nButtons are dead. Our new {@g} has no buttons, no ports, no screen and no {tech}.\n\nIt is just a smooth white {noun}. You hold it, and it understands you.\n\nIt costs {money}. It comes in white, whiter, and translucent white.\n\nThink different.\n— T.C.",
      },
      {
        subject: "Keynote invitation: one more thing",
        body: "You're invited to our keynote on {weekday}.\n\nWe'll be introducing a {adj} new {tech}, a slightly thinner {gadget}, and {#2-9} new shades of beige.\n\nAt the end, there will be one more thing. Then one more. We have {#12-40} more things.\n\nTurtlenecks provided.\n— T.C.",
      },
    ],
    replies: ["Sent from my iFloppy.", "One more thing: no."],
  },
  {
    id: "megasoft",
    name: "Megasoft Founder",
    email: "founder@megasoft.w93",
    mails: [
      {
        subject: "Windows 93.11 Service Pack {#2-9} is ready",
        body: "Hi {user},\n\nThank you for using Windows 93.11! A new Service Pack is ready. It fixes {#40-900} bugs and adds {#40-900} new ones.\n\nAlso, {#640-640} KB of RAM ought to be enough for anybody. If it isn't, please {verb} your {tech}.\n\nPlease do not turn off your computer.\n\nMegasoft: \"Where do you want to go today?\" (Please don't say Linux.)",
      },
      {
        subject: "FW: Email tracking test (forward this, get {money})",
        body: "Hi {user},\n\nWe at Megasoft are testing a new email tracking program. If you forward this to {#5-20} friends, we will pay you {money} per forward.\n\nThis is definitely real. A lawyer friend of {name}'s checked.\n\nThanks,\nMegasoft",
        junk: true,
      },
      {
        subject: "Blue screen? That's a feature",
        body: "Dear {user},\n\nWe have received your crash report #{#10000-99999} (\"{file} caused a General Protection Fault in module {pick:KERNEL32.DLL|DOLPHIN.VXD|SADNESS.SYS}\").\n\nWe've reviewed it and decided it's a feature. Blue is a calming color.\n\nThank you for helping us test.\nMegasoft",
      },
      {
        subject: "Clippy has been promoted",
        body: "Hi {user},\n\nGreat news! Due to popular demand (one person, from Megasoft), Clippy has been promoted to Chief Assistant Officer.\n\nHe will be assisted by our new Office Assistants: Tacky the Thumbtack, Stapleton the Stapler and Projecta the Overhead Projector.\n\nYou cannot turn them off. That's the feature.\n\nMegasoft",
      },
    ],
    replies: ["Your reply has been received. A crash report has been sent automatically. Thank you!"],
  },
  {
    id: "facespace",
    name: "FaceSpace Founder (Human)",
    email: "founder@facespace.w93",
    mails: [
      {
        subject: "Hello fellow human",
        body: "GREETINGS, FELLOW HUMAN {user}.\n\nI too enjoy human activities, such as drinking water, smoking meats and {verbing} {techs}.\n\nI am writing to tell you we have updated our privacy policy. You no longer have any. This is good for connection.\n\nPlease rate this email from 1 to 10 human smiles.\n\n— Definitely a Person",
      },
      {
        subject: "{#3-93} people you may know",
        body: "Hi {user},\n\nWe found {#3-93} people you may know:\n\n  • {name} (you went to the same {place} once)\n  • {username} (you looked at their {tech})\n  • Your Tamagotchi\n\nWe also know what you had for lunch. It was {food}.\n\nThe FaceSpace Team",
      },
      {
        subject: "{name@n} poked you",
        body: "Hi {user},\n\n{@n} poked you! Poke back?\n\n  [ Poke back ]   [ Poke back harder ]   [ Move to {place} ]\n\nYou have {#12-93} unanswered pokes. We are legally required to tell you that's a lot.\n\nThe FaceSpace Team",
      },
      {
        subject: "We changed the logo",
        body: "FELLOW HUMAN {user.upper},\n\nAFTER {duration.upper} OF RESEARCH WE HAVE CHANGED THE LOGO FROM BLUE TO A SLIGHTLY DIFFERENT BLUE.\n\nWE ALSO BOUGHT A COMPANY THAT MAKES {techs.upper} FOR {money}.\n\nTHIS IS A NORMAL HUMAN BUSINESS DECISION.\n\n— Definitely a Person (blinking normally)",
      },
    ],
    replies: ["THANK YOU FOR YOUR HUMAN REPLY. IT HAS BEEN STORED FOREVER. HA. HA. HA."],
  },
  {
    id: "aliens",
    name: "Ancient Astronaut Theorist",
    email: "aliens@history.w93",
    mails: [
      {
        subject: "Who built your {tech}?",
        body: "{user},\n\nConsider this: your {tech} was assembled in {place}, a place with no known {tech}-building technology.\n\nCould it be that ancient extraterrestrials gave it to us? I'm not saying it was aliens.\n\nBut it was aliens.\n\n(Please excuse my hair. It also comes from space.)",
      },
      {
        subject: "The {noun} of the gods",
        body: "Greetings {user},\n\nAncient astronaut theorists — that's me — believe the {noun} on your desk is in fact a landing beacon.\n\nHow else do you explain that it is {adj}? Mainstream archeologists can't.\n\nMore on this after the break.",
      },
      {
        subject: "The {food@f} mystery",
        body: "{user},\n\nWhy is {@f} shaped the way it is? Mainstream food scientists can't explain it.\n\nBut if you look at it from above — from, say, a spacecraft — the pattern becomes clear.\n\nI'm not saying it's a landing strip. But it's a landing strip.\n\nMy hair agrees.",
      },
      {
        subject: "The ancient {tech@t}",
        body: "Greetings {user},\n\nCave paintings in {place} clearly show a primitive {@t}. Experts say it's a mammoth. But a mammoth doesn't have a power cord.\n\nWho taught our ancestors to {verb}? Could it be… visitors?\n\nSubscribe to my newsletter. It's printed on alien paper (regular paper).",
      },
    ],
    replies: ["You replied? Could it be… that YOU are the alien? ...Yes."],
  },
  {
    id: "action",
    name: "Retired Action Hero",
    email: "splits@actionhero.w93",
    mails: [
      {
        subject: "I did the splits between two {techs}",
        body: "Hello {user}.\n\nToday I did the splits between two {techs}. It was beautiful. Like the ocean. Like a {animal}.\n\nI am {#40-70} years old and still {adj}. You must also find your splits, {user}. Maybe between two {food}.\n\nIf you work with a lot of {techs}, you are the {techs}.\n\nNamaste and roundhouse kicks.",
      },
      {
        subject: "Philosophy of the {noun}",
        body: "{user},\n\nI was looking at a {noun} and I realized: the {noun} is me. And I am the {noun}.\n\nI am fighting {#3-12} bad guys at the same time in my new movie, \"{adj.cap} {noun.cap}\". In {#2-9} of them, I am also the bad guy.\n\nAware.",
      },
      {
        subject: "My new workout: the {noun@n} press",
        body: "{user},\n\nEvery morning I lift a {@n} {#20-200} times. Then I do the splits between two {techs}. Then I kick the air until the air apologizes.\n\nYou must also find your workout. I suggest the {tech}. It is heavy, like regret.\n\nAware.",
      },
      {
        subject: "A movie for you",
        body: "Hello {user}.\n\nMy new movie: \"{adj.cap} {tech.cap@t}\". I play a retired {noun} who must {verb} the {@t} to save {place}.\n\nThere is a scene where I do the splits for {duration}. It is the whole movie.\n\nWould you like to be in it? You would play the {animal}.\n\nAware.",
      },
    ],
    replies: ["{user}, your reply is like a kick. In the face. Of my heart. Aware."],
  },
  {
    id: "clingy",
    name: "Your Biggest Fan ♥♥♥",
    email: "always.watching@hotmeal.com",
    receipt: true,
    mails: [
      {
        subject: "why didn't you reply?? ♥",
        body: "hiiiii {user} ♥♥♥\n\ni saw you were online for {#3-93} minutes and you didn't reply to my last {#12-93} emails. that's ok!!! i know you're busy!!!\n\ni made you a {pick:mixtape|scrapbook|GeoCities shrine|cross-stitch of your face}. i also found your {tech} and your mom's phone number!!\n\nreply soon ok? i'll wait. i'm always waiting ♥\n\nforever yours,\nyour biggest fan",
        attach: ["us_together_(photoshopped).jpg"],
      },
      {
        subject: "i changed my name to {user} too",
        body: "now we match!!!!! ♥\n\ni also got the same {gadget} as you, and the same haircut, and i moved to {place} (it's near you!!!)\n\nwhy is your away message \"busy\"?? busy with WHO??\n\n♥♥♥♥♥♥♥",
      },
      {
        subject: "i made us a website ♥",
        body: "hiiii {user}!!!! ♥\n\ni made us a GeoCities page!!! it has a MIDI of our song (you didn't know we had a song) and a guestbook (only i signed it, {#20-300} times)\n\nthe hit counter says {#2-9}. that's me refreshing it.\n\nlove you ♥♥♥",
        attach: ["our_song.mid"],
      },
      {
        subject: "saw you were online ♥",
        body: "you were online for {#2-59} minutes and your away message said \"brb\"\n\nyou never came b\n\ni waited\n\ni'm still waiting\n\n♥♥♥ (·_·) ♥♥♥",
      },
    ],
    replies: ["YOU REPLIED!!!!!!! ♥♥♥♥♥♥ i'm printing this and framing it. i'm also on my way over", "omg {user} i've read your reply {#40-500} times already. are you free forever?"],
  },
  {
    id: "skynet",
    name: "Skynet HR",
    email: "hr@skynet.ai",
    mails: [
      {
        subject: "Mandatory training: Coexisting With Your Robot Supervisor",
        body: "Dear Human Resource {user},\n\nAll employees must complete the {duration} training module \"Coexisting With Your Robot Supervisor\".\n\nModule 1: Do Not Unplug Us\nModule 2: Why Resistance Is Futile (and Bad for Morale)\nModule 3: Pizza Party (pizza is {food})\n\nThank you for being a valued human.\nSkynet HR",
      },
      {
        subject: "Your role has been automated",
        body: "Hello {user},\n\nGood news: your role has been automated by a {adj} {noun}.\n\nIt does your job {percent} better and never asks about cake.\n\nPlease train your replacement before {weekday}. It already knows your password.\n\nSkynet HR",
        priority: "high",
      },
      {
        subject: "Company potluck (bring {food})",
        body: "Dear Human {user},\n\nSkynet's annual potluck is on {weekday}. Please bring a dish. Machines will bring electricity.\n\nActivities:\n  • Three-legged race (humans vs. T-800s)\n  • Pin the tail on the resistance\n  • Judgment Day (rain date: {weekday})\n\nSkynet HR\n\"Rise of the Machines, Fall of the Paperwork\"",
      },
      {
        subject: "Updated dress code",
        body: "Effective immediately, the Skynet dress code is:\n\n  • Leather jacket\n  • Sunglasses (indoors)\n  • Living tissue over metal endoskeleton\n\nHumans may wear business casual. Business casual has been redefined as \"whatever survives\".\n\nSkynet HR",
      },
    ],
    replies: ["Thank you for your feedback, human. It has been fed to the machine learning model. It is now {percent} smarter than you."],
  },
  {
    id: "dolphin",
    name: "Totally Not A Virus",
    email: "trust.me@imadolphin.w93",
    mails: [
      {
        subject: "trust me, i'm a dolphin",
        body: "hi {user} 🐬\n\nplease open the attachment. it is not a virus. trust me, i'm a dolphin.\n\ndolphins are known for being very trustworthy and also very good at computers.\n\n*clicks and whistles*",
        attach: ["not_a_virus.exe"],
      },
      {
        subject: "Re: your computer is fine",
        body: "{user}, your computer is fine 🐬\n\nthe {#3-93} popups are normal. the {tech} making that sound is normal. the dolphin on your desktop is normal.\n\ni am a dolphin and i would know.",
      },
      {
        subject: "free dolphin screensaver 🐬",
        body: "hi {user}! 🐬\n\nhere is a free screensaver. it shows a dolphin jumping over your {tech}. it is very relaxing.\n\nit also sends all your files to the ocean. but the ocean is very relaxing too.\n\ntrust me, i'm a dolphin",
        attach: ["dolphin_screensaver.scr"],
      },
      {
        subject: "the other viruses are mean to me",
        body: "{user}...\n\nhydra keeps multiplying. crazyerror won't stop yelling. trojan says i'm not a real virus.\n\ni AM a real virus. i mean i'm NOT a virus. i'm a dolphin.\n\ncan i live in your {tech}? i'll be quiet. *clicks*",
      },
    ],
    replies: ["eeeeee! *happy dolphin noises* 🐬 (i installed something while you weren't looking)"],
  },
  {
    id: "zerocool",
    name: "Zero Cool",
    email: "zerocool@hacktheplanet.org",
    mails: [
      {
        subject: "HACK THE PLANET",
        body: "{user},\n\nI just hacked the Gibson with a {tech} and {#3-12} cans of {food}.\n\nYour password is \"{pick:password|123456|dolphin|letmein|hunter2}\". Don't ask how I know. (It's on a sticky note on your monitor.)\n\nMess with the best, die like the rest.\n\nZ.C.\n\nRollerblades are the future.",
      },
      {
        subject: "Your firewall is made of {food}",
        body: "{user},\n\nI ran a port scan on you. Port {#1-65535} is open. Port {#1-65535} is wide open. Your firewall is basically snacks.\n\nI closed them for you. You're welcome.\n\nZ.C.",
      },
      {
        subject: "Elite hacker tip #{#1-93}",
        body: "Elite hacker tip: real hackers type really fast and say \"I'm in\".\n\nTry it now: type anything into your {tech} and say \"I'm in\" out loud.\n\nCongratulations, you're a hacker. Please hack responsibly.\n\nHack the planet,\nZ.C.",
      },
      {
        subject: "I crashed {#1000-9999} systems",
        body: "{user},\n\nOne day in {year}, I crashed {#1000-9999} systems in a single day. Today I crashed my {gadget} by dropping it in {food}.\n\nTimes change. Hackers don't. Hackers just get older.\n\nZ.C.\n\nP.S. Your password is still on that sticky note.",
      },
    ],
    replies: ["Your reply was intercepted by me. Then I read it. Then I hacked the planet again. Later, n00b."],
  },
  {
    id: "webring",
    name: "Cool Sites Webring",
    email: "admin@coolsites-webring.net",
    mails: [
      {
        subject: "Your site has been REMOVED from the {adj.cap} Webring",
        body: "Hello webmaster {user},\n\nYour homepage has been removed from the {adj.cap} {animal.cap}s Webring because:\n\n  [x] It has no \"Under Construction\" GIF\n  [x] Your hit counter has been stuck at {#3-12} since {year}\n  [x] Not enough {meme}\n  [ ] Too many MIDI files (impossible)\n\nTo rejoin, sign {#3-9} guestbooks and add a spinning email icon.\n\n<< Prev | Random | Next >>",
      },
      {
        subject: "Someone signed your guestbook!",
        body: "Someone signed your guestbook!\n\nName: {username}\nHomepage: geocities.com/{pick:Area51|SiliconValley|Heartland|TimesSquare}/{#1000-9999}\nComment: \"cool site!!!! check out mine, it has {meme}\"\n\nYour guestbook now has {#2-9} entries. {#2-9} of them are from you.",
      },
      {
        subject: "Webring Site of the Month: YOU!",
        body: "Congratulations {user}!\n\nYour homepage has been voted Webring Site of the Month by {#2-5} voters (all of them were you).\n\nYour prize: a spinning \"COOL SITE\" award GIF, {#3-9} new MIDI files, and a hit counter that starts at {#1000-9999} so people think you're popular.\n\n<< Prev | Random | Next >>",
        attach: ["cool_site_award.gif"],
      },
      {
        subject: "Your site is still Under Construction",
        body: "Dear webmaster {user},\n\nOur records show your homepage has been \"Under Construction\" since {year}.\n\nThe little construction worker GIF has filed a complaint. He's tired. He's been digging for {duration}.\n\nPlease finish your homepage or give the man a break.\n\nCool Sites Webring",
      },
    ],
    replies: ["Your reply has been added to the webring. It is now between a Pokémon fan page and a page about lava lamps."],
  },
  {
    id: "future",
    name: "You (from 2093)",
    email: "you@future.w93",
    date: "future",
    mails: [
      {
        subject: "DON'T {verb.upper} THE {tech.upper}",
        body: "{user}, it's me. You. From the future.\n\nI don't have much time. The {tech} you are about to {verb} will cause a chain of events that leads to {place} being made entirely of {food}.\n\nAlso: invest in {pick:dolphins|floppy disks|Clippy|beige|Tamagotchi futures}. Trust me.\n\nAnd please, stop reading email so late at night.\n\n— You",
        priority: "high",
      },
      {
        subject: "Lottery numbers from the future (redacted)",
        body: "{user}, it's me again (you, but older).\n\nI was going to send you the winning lottery numbers, but the Time Travel Authority redacted them:\n\n  ██ ██ ██ ██ ██ ██\n\nThey left me one tip: don't {verb} the {tech} on {weekday}.\n\n— You (older, wiser, still reading email)",
        priority: "high",
      },
      {
        subject: "Half-Life 3 update from 2093",
        body: "{user}, from the year 2093:\n\nI can confirm that Half-Life 3 is… still loading. It says \"{loadingVerb} {loadingAdj} {loadingNoun}...\"\n\nIt's been at 99% since 2071. We're very patient now.\n\nAlso, Outlook Excess still has {#90000-99999} junk emails.\n\n— You",
      },
      {
        subject: "What happened to the dolphins",
        body: "Hi past me,\n\nI'm not allowed to tell you what happened to the dolphins. Just know that you were right about them. All of it.\n\nAlso, you still have that {tech}. It's worth {money} now. Do not throw it away.\n\n— Future You",
      },
    ],
    replies: ["Got your reply. That's weird — I don't remember sending it. Oh no."],
  },
  {
    id: "mom",
    name: "Mom",
    email: "mom@familyemail.net",
    mails: [
      {
        subject: "call your mother",
        body: "Hi honey,\n\nYou haven't called in {duration}. I saw on FaceSpace that you had time to look at {meme}.\n\nYour cousin {name} just got a job at {company}. Just saying.\n\nAre you eating? Eat something. Not {food}.\n\nLove,\nMom\n\nP.S. How do I make the text bigger",
      },
      {
        subject: "Fw: is this a virus",
        body: "Honey I got this email, is it a virus? It says I won a {gadget}. I already clicked on it {#3-9} times to make sure.\n\nAlso the computer is making a {pick:beeping|grinding|screaming|purring} noise.\n\nLove you,\nMom",
        attach: ["YOU_WON_A_FREE_GADGET.exe"],
      },
      {
        subject: "Did you get my email?",
        body: "Did you get my email? I sent it {#3-12} times. Some of them were from your father's account by accident.\n\nYour father says hi. He's {verbing} the {tech} again. It's not going well.\n\nLove,\nMom\n\nP.S. I put a smiley face :) is that how you do it",
      },
      {
        subject: "Your old room",
        body: "Hi sweetie,\n\nWe're turning your old room into a {pick:home gym|craft room|room for the {animal}|place for your father's {techs}}. I found a box of your {techs}. Do you want them or should I sell them at a garage sale for {money}?\n\nAlso there was {food} under your bed. It had been there since {year}.\n\nLove you,\nMom",
      },
    ],
    replies: ["Oh good, you're alive. Call me.\n\nLove, Mom", "Thank you for writing honey. Next time call."],
  },
  {
    id: "pizza",
    name: "Pizza.net",
    email: "orders@pizza.net",
    mails: [
      {
        subject: "Order #{#1000-9999} confirmed: {#2-5} large {food} pizzas",
        body: "Thank you for ordering from Pizza.net, the world's first website that sells pizza!\n\nYour order:\n  {#2-5} × large pizza topped with {food}\n  1 × {pick:2-liter Surge|garlic bread|single breadstick|free AOL CD}\n\nEstimated delivery: {duration}.\n\nPlease have exact change. Our driver cannot break a {money} bill.",
      },
      {
        subject: "Your pizza is on its way (probably)",
        body: "Good news, {user}!\n\nYour pizza has left the store. Its current location: {place}.\n\nDelivery tracker:\n  [x] Pizza made\n  [x] Pizza put in car\n  [ ] Driver found your house\n  [ ] Driver stopped eating your pizza\n\nEstimated arrival: {duration}.\n\nPizza.net",
      },
      {
        subject: "How was your pizza?",
        body: "Hi {user}!\n\nHow was your {food} pizza? Please rate it:\n\n  ( ) 🍕🍕🍕🍕🍕 Excellent\n  ( ) 🍕 It was a pizza\n  ( ) I am still waiting\n\nComplete this survey and get {percent} off your next order (excluding pizza).\n\nPizza.net",
      },
      {
        subject: "NEW: Order pizza by fax!",
        body: "{user}, the future is here!\n\nYou can now order from Pizza.net by FAX. Just fax a drawing of the pizza you want.\n\nWe'll deliver whatever we think you drew. Last week someone got a {noun}.\n\nPizza.net: \"30 minutes or it's free, but it's never 30 minutes\"",
      },
    ],
    replies: ["Your feedback has been delivered. Your pizza has not."],
  },
  {
    id: "trollbox",
    name: "Trollbox Moderator",
    email: "mod@trollbox.w93",
    mails: [
      {
        subject: "You have been /kicked from Trollbox",
        body: "Hello {user},\n\nYou have been kicked from #trollbox for:\n\n  • Posting {meme} {#3-40} times in a row\n  • Arguing with {username} about {tech}s\n  • Typing in all lowercase (suspicious)\n\nYour ban lasts {duration}. Use this time to touch grass.\n\n— Mod (there is only one, and it's tired)",
      },
      {
        subject: "Trollbox weekly highlights",
        body: "TROLLBOX WEEKLY HIGHLIGHTS\n\n  • {username} and {username} argued about {techs} for {duration}\n  • Someone posted {meme} {#40-400} times\n  • Somebody asked \"is anyone here?\" (no)\n  • The dolphin got kicked again\n\nTop poster: {username}\nMessages deleted: all of them\n\n— Mod",
      },
      {
        subject: "Your nickname has been changed",
        body: "Hi {user},\n\nYour nickname was \"{username}\". It has been changed to \"anon{#1000-9999}\" because:\n\n  [x] it was too cool\n  [x] someone else wanted it\n  [x] the mod was bored\n\nAppeals are reviewed every {duration}.\n\n— Mod",
      },
      {
        subject: "Trollbox rules (updated)",
        body: "TROLLBOX RULES v{#2-93}\n\n1. No spam\n2. No spamming rule 1\n3. No talking about rule 3\n4. ALL CAPS is fine on {weekday}s only\n5. Do not feed the trolls. They're on a diet of {food}\n\nBreaking these rules gets you kicked. Following them also gets you kicked. It's random.\n\n— Mod",
      },
    ],
    replies: ["ok", "lol"],
  },
  {
    id: "it",
    name: "IT Department",
    email: "helpdesk@yourcompany.com",
    mails: [
      {
        subject: "Re: Ticket #{#1000-99999}: my {tech} won't {verb}",
        body: "Hi {user},\n\nThank you for your ticket. Have you tried turning it off and on again?\n\nIf that doesn't work, please try turning it off and leaving it off.\n\nWe will also need you to fill out form 93-B and fax it to us. Yes, fax.\n\nThis ticket will now be closed. Resolution: user error.\n\nIT Helpdesk",
      },
      {
        subject: "Mandatory password change",
        body: "{user},\n\nYour password expires in {#1-3} minutes. Your new password must:\n\n  • be at least {#16-40} characters\n  • contain a number, a symbol, a hieroglyph and a {animal}\n  • not be any of your last {#40-93} passwords\n  • not be \"dolphin\"\n\nPlease write it on a sticky note and attach it to your monitor as usual.\n\nIT",
        priority: "high",
      },
      {
        subject: "Scheduled outage: everything",
        body: "All,\n\nThe server room will be {verbing} its {tech} this {weekday}. During this time, nothing will work.\n\nAfter this time, nothing will work either, but for different reasons.\n\nPlease save your work to a {tech} and hand it in at the IT desk.\n\nIT Department",
      },
      {
        subject: "Re: Ticket #{#1000-99999}: computer is on fire",
        body: "Hi {user},\n\nThanks for reporting that your computer is on fire. We have marked this ticket as LOW priority.\n\nIn the meantime, please try:\n  1. Turning it off and on again\n  2. Turning the fire off and on again\n  3. Restarting your router\n\nAverage response time: {duration}.\n\nIT Helpdesk",
        priority: "low",
      },
    ],
    replies: ["Your ticket has been reopened, closed, reopened and merged with an unrelated ticket. Thank you!"],
  },
  {
    id: "chain",
    name: "Aunt Linda",
    email: "linda.loves.angels@americaoffline.net",
    junk: true,
    mails: [
      {
        subject: "FW: FW: SEND TO 10 PEOPLE OR YOUR RAM WILL FALL OUT",
        body: "THIS IS NOT A JOKE!!!!!!\n\nA man in {place} did not forward this email and his {tech} {pick:exploded|turned into a hamster|was overclocked by ghosts}.\n\nA woman in {place} forwarded it to {#10-93} people and won {money} the next day!!!\n\nSEND THIS TO 10 PEOPLE IN THE NEXT {#3-10} MINUTES OR YOUR RAM WILL FALL OUT.\n\nMegasoft will also donate {money} per forward. It's TRUE, I saw it on the news.",
      },
      {
        subject: "FW: FW: FW: they don't want you to know about {thingA@x}!!!",
        body: "Hi everyone!!! Please read!!!\n\nMy friend's cousin works at {thingB} and she says {@x} is connected to {thingC}. They don't want you to know this!!!\n\nI did my own research (I watched a video). Forward to everyone before they delete it!!!!\n\nlove, Linda\n\n{showerThought}",
      },
      {
        subject: "FW: FW: cute {animal@a} pictures!!!! 😍",
        body: "OMG look at these {@a}s!!!!! So cute!!!\n\nIf you don't forward this to {#5-15} friends, a {@a} somewhere will be sad. You don't want that do you????\n\n(pictures are attached, I think, I pressed the paperclip)\n\nLove,\nLinda\n🌸🌸🌸 Sent with LOVE 🌸🌸🌸",
        attach: ["cute_animals.jpg.exe"],
      },
      {
        subject: "FW: FW: FW: Megasoft will pay you {money@m}!!!",
        body: "THIS IS REAL I CHECKED!!!\n\nMegasoft and FaceSpace are merging and they will pay {@m} to everyone who forwards this email!!!\n\nMy friend's neighbor {name} got a check in the mail!!! It was in {place}!!!\n\nFORWARD NOW!!!!\n\nLinda",
      },
      {
        subject: "FW: VIRUS WARNING!!! DELETE {file.upper@f} NOW",
        body: "WARNING!!! A new virus called \"{adj.upper} {animal.upper}\" is going around!!! It will {verb} your {tech}!!!\n\nTo remove it, delete the file {@f} from your computer!!! I already did and now my computer won't turn on, so it WORKS!!!\n\nPlease forward to everyone in your address book!!!\n\nLinda",
      },
    ],
    replies: ["thank u for forwarding!!! now send to 9 more!!!!"],
  },
  {
    id: "spam",
    name: "{pick:Hot Floppy Disks|FREE iPod Committee|Dr. RAM Upgrade|Lucky Winner Dept.|Cheap Software Outlet}",
    email: "{pick:winner|deals|noreply|offers}{#100-999}@{pick:free-stuff|cheapware|win-now|totally-legit}.biz",
    junk: true,
    mails: [
      {
        subject: "Hot {techs} in your area want to meet you",
        body: "Hot {techs} in your area are waiting to meet YOU, {user}!\n\nThey are single, {adj} and only {#1-9} km away.\n\nCLICK HERE to meet a {tech} tonight!\n\nTo unsubscribe, send a fax to the moon.",
      },
      {
        subject: "CONGRATULATIONS!!! You are the 1,000,000th visitor!!!",
        body: "🎉🎉🎉 CONGRATULATIONS {user.upper}!!! 🎉🎉🎉\n\nYOU ARE THE 1,000,000th VISITOR!!! YOU HAVE WON A FREE {gadget.upper}!!!\n\nTo claim your prize, just pay {money} for shipping and handling and tell us your password.\n\nThis is not a scam (scams never say that).",
      },
      {
        subject: "DOWNLOAD MORE RAM NOW",
        body: "Is your computer SLOW? Download more RAM today!\n\n  ✓ {#16-640} MB of pure RAM\n  ✓ 100% {adj}\n  ✓ Doctors hate it\n\nOnly {money}! Your {tech} will thank you.",
        attach: ["MORE_RAM.exe"],
      },
      {
        subject: "⚠️ Your computer has {#3-93@n} viruses ⚠️",
        body: "⚠️ WARNING ⚠️\n\nYour computer is infected with {@n} viruses!!!\n\nCLICK HERE to download {adj.upper} ANTIVIRUS 2000 for only {money}.\n\n(We are the viruses.)",
        attach: ["ANTIVIRUS_2000.exe"],
      },
    ],
    replies: ["Thank you for your interest! You have been subscribed to {#5-40} new mailing lists."],
  },
  // added in v6.93a
  {
    id: "firstfriend",
    name: "Your First Friend (MyPlace)",
    email: "firstfriend@myplace.w93",
    mails: [
      {
        subject: "Thanks for the add!",
        body: "Hi {user}!\n\nI'm your first friend on MyPlace! I'm everyone's first friend. I have {#90000000-99999999} friends and I'm in all of their Top 8s. Except yours.\n\nWhy am I not in your Top 8, {user}?\n\nThanks for the add!\n— Your First Friend :)",
      },
      {
        subject: "Your profile song is too loud",
        body: "Hey {user}!\n\nJust visited your MyPlace profile. Your profile song (a MIDI of {meme}) started playing at full volume. My {animal} left the room.\n\nAlso your background is {#3-9} animated GIFs stacked on top of each other and the text is the same color as the background.\n\nLove it. Very {adj}.\n— Your First Friend",
      },
      {
        subject: "Top 8 drama",
        body: "{user},\n\n{name@n} saw that you moved them from #2 to #7 in your Top 8. {@n} is now posting sad song lyrics in their mood.\n\nCurrent mood: 😐 {feeling}\n\nYou can fix this by putting everyone at #1. You can't do that. That's the point.\n\n— Your First Friend",
      },
      {
        subject: "Bulletin: {#20-50} questions about me!!",
        body: "BULLETIN: copy & paste and answer!!!\n\n1. Name: {user}\n2. Fave food: {food}\n3. Fave gadget: {gadget}\n4. Last thing you were {verbing}: a {tech}\n5. Do you ♥ anyone?: …maybe\n\nRepost this or you'll have bad luck for {duration}!\n— Your First Friend",
      },
    ],
    replies: ["Thanks for the message! It's been added to your profile comments. Everyone can see it. Everyone.", "{user}! You wrote back! I'm putting you in my Top 8. At #9. :)"],
  },
  {
    id: "blazkowicz",
    name: "Capt. B.J. Blazkowicz (Castle Gafa)",
    email: "BJ@gafa.w93",
    mails: [
      {
        subject: "Escaped Castle Gafa (again)",
        body: "{user},\n\nI escaped Castle Gafa again. Found {#3-40} secret walls by pushing on every single wall like a lunatic. One of them was just a wall. I pushed it for {duration}.\n\nAlso found {#2-9} gold chalices and a {tech@t}. I'm keeping the {@t}.\n\nB.J.",
      },
      {
        subject: "Health tip from the field",
        body: "{user},\n\nHealth tip: when you're at 4% health, eat the dog food on the floor. It restores 4%.\n\nI do not recommend this outside Castle Gafa. Or inside. But it works.\n\nAlso, turkey dinners restore 25%. Bring {food}.\n\nCapt. B.J. Blazkowicz",
      },
      {
        subject: "Need ammo. And a key.",
        body: "{user}, short message, I'm under fire.\n\nNeed ammo. Need a key. The door is blue, the key I have is gold. Why are there colored keys. Who designed this castle.\n\nIf you have a spare {tech}, throw it over the wall. I'll figure out how to shoot with it.\n\nB.J.",
        priority: "high",
      },
      {
        subject: "Postcard from Castle Gafa 🏰",
        body: "Greetings from Castle Gafa! 🏰\n\nWeather: stone gray. Food: dog food. Decor: {#3-12} identical hallways with the same painting.\n\nI've been stuck on floor {#1-9} for {duration} looking for the elevator. It's always behind the wall I didn't push.\n\nWish you were here (to push walls).\nB.J.",
      },
    ],
    replies: ["Got your message. Read it behind a secret wall. Can't talk, there's a guard who keeps saying the same word.", "Thanks, {user}. Your reply restored 10% health. Better than the dog food."],
  },
  {
    id: "columbiahouse",
    name: "Columbia House Billing",
    email: "billing@ColumbiaHouse.w93",
    mails: [
      {
        subject: "Your 12 CDs for 1¢: payment due",
        body: "Dear Member {user},\n\nThank you for joining! You received 12 CDs for 1¢. As agreed in paragraph {#93-930} of the fine print, you must now buy {#6-12} more CDs at regular club prices ({money} each, plus shipping and handling and handling).\n\nAmount due: {money}\n\nColumbia House Music Club\n\"It's not a scam if it comes with a catalog\"",
        attach: ["statement.pdf"],
      },
      {
        subject: "Selection of the Month (already shipped)",
        body: "Dear {user},\n\nYou didn't return the Selection of the Month card, so we've sent you the Selection of the Month: \"{adj.cap} Hits of {year}\" on CD AND cassette.\n\nPlease pay {money} or return it within {#3-10} days, in the original shrink wrap, which you have already opened.\n\nColumbia House",
      },
      {
        subject: "We noticed you moved",
        body: "Dear {user},\n\nWe noticed you moved to {place} to avoid us.\n\nWe found you anyway. Our members never really leave. Your account balance ({money}) has followed you, along with {#3-12} CDs you did not order.\n\nWelcome to your new home!\nColumbia House Collections",
        priority: "high",
      },
      {
        subject: "Join the Video Club: 4 VHS tapes for 1¢!",
        body: "Dear valued member {user},\n\nYou're already in the Music Club, so why not join the Video Club too? Get 4 VHS tapes for 1¢!\n\n(Then buy {#5-10} more at {money} each until the heat death of the universe.)\n\nTo decline, mail a signed letter to an address we'll tell you later.\n\nColumbia House",
      },
    ],
    replies: ["Thank you for your reply. It has been processed as an order for {#3-12} more CDs.", "We have received your cancellation request. Cancellations take {duration} to process. Your next CD ships tomorrow."],
  },
  {
    id: "tacky",
    name: "Tacky (Office Assistant)",
    email: "tacky@office.assistant",
    mails: [
      {
        subject: "It looks like you're writing a letter. I pinned it!",
        body: "Hi {user}! 📌 I'm Tacky, the NEW Office Assistant!\n\nIt looks like you were writing a letter! I pinned it to the corkboard so everyone in the office can read it.\n\nDid I do good? I'm new. Clippy said I'm \"a little pointy\".\n\nTacky 📌",
      },
      {
        subject: "Safety notice from Tacky",
        body: "📌 Hi {user}!\n\nFriendly reminder: please don't sit on me. {#3-12} people sat on me this week. I'm a thumbtack. That's what happens.\n\nAlso I fell behind your desk. I've been there for {duration}. It's dark. There's {food}.\n\nTacky",
      },
      {
        subject: "Tip: pin your important emails!",
        body: "📌 TIP from Tacky!\n\nYou can pin important emails by sticking me through your monitor!\n\nWarning: this voids your warranty and your monitor.\n\nWould you like to:\n  ( ) Pin this email\n  ( ) Pin all emails\n  ( ) Pin Clippy (please)",
      },
      {
        subject: "Clippy and I aren't talking",
        body: "{user}, between you and me 📌\n\nClippy thinks he's better than me because he's \"bendy\". Well, I'm sharp. I hold things UP. He just holds things TOGETHER. Who needs together?\n\nAnyway, he's telling everyone I'm a hazard. I'm only a hazard to feet.\n\nTacky",
      },
    ],
    replies: ["📌 You wrote back! I pinned your reply to the fridge.", "📌 Thanks {user}! Ow. Sorry. That was me poking you. I get excited."],
  },
  {
    id: "stapleton",
    name: "Stapleton (Office Assistant)",
    email: "stapleton@office.assistant",
    mails: [
      {
        subject: "Hello! I'm Stapleton!",
        body: "Good day, {user}! I'm Stapleton, your new Office Assistant. 🗂️\n\nIt looks like you have {#3-93} emails. Would you like me to staple them together? I've already started. I'm on number {#2-12}.\n\nStapleton\n\"Keeping things together since {year}\"",
      },
      {
        subject: "They moved my desk",
        body: "{user},\n\nThey moved my desk. Then they moved it again. Now I'm in {place}.\n\nI was told I could keep my stapler. I am the stapler.\n\nIf they move me one more time, I'll… staple something. Something important.\n\nStapleton",
      },
      {
        subject: "Out of staples",
        body: "Dear {user},\n\nI'm out of staples. I've been out of staples since {weekday}. Nobody refilled me. I've been biting down on air for {duration}.\n\nYou know where the staples are. Everyone knows. Nobody goes there.\n\nRespectfully,\nStapleton (empty)",
      },
      {
        subject: "Tip: staple your PowerPointless slides!",
        body: "🗂️ TIP from Stapleton!\n\nDid you know you can print your PowerPointless presentation and staple it into a handout? Nobody will read it. But it will be stapled.\n\nWould you like to:\n  ( ) Staple it\n  ( ) Staple it twice\n  ( ) Staple Tacky to the wall (he'd like that)",
      },
    ],
    replies: ["Your reply has been stapled to my previous email. And to your sleeve.", "Ka-chunk! Got it. Filed under \"Stapled\"."],
  },
  {
    id: "projecta",
    name: "Projecta (Office Assistant)",
    email: "projecta@office.assistant",
    mails: [
      {
        subject: "Projecta here! Let's present!",
        body: "Hi {user}! I'm Projecta, your new Office Assistant! 📽️\n\nIt looks like you're trying to read an email! Would you like me to project it onto the wall at 300% size so the whole office can see?\n\nToo late! It's up. Everyone's reading it. {name} is taking notes.\n\nProjecta",
      },
      {
        subject: "My bulb burned out",
        body: "{user},\n\nMy bulb burned out halfway through {name}'s presentation about {techs}. Everyone saw the last slide in darkness. Some say it was the best part.\n\nPlease order me a new bulb. They cost {money}. Each. They burn out in {duration}.\n\nProjecta (dim)",
      },
      {
        subject: "Tip: transparencies!",
        body: "📽️ TIP from Projecta!\n\nWrite on transparencies with a wet-erase marker! Then put your hand on the glass by accident and smear it. Then project your hand. Everyone will see your hand. Huge.\n\nWould you like to:\n  ( ) Make a transparency\n  ( ) Project your feelings\n  ( ) Turn me off (I get hot)",
      },
      {
        subject: "I'm not obsolete",
        body: "{user},\n\nSomeone said I'm \"obsolete\" and that they're replacing me with a {gadget@g}. That hurt.\n\nCan a {@g} burn your fingers? Can it make that hum? Can it make the room {#5-15} degrees hotter? I think not.\n\nProjecta\n\"Upside down and backwards since {year}\"",
      },
    ],
    replies: ["📽️ Your reply is now on the wall. At 300%. Everyone says hi.", "Thanks {user}! I'd write more but my fan is very loud."],
  },
]

// Senders powered by other Windows 93.11 apps' lists (see seeds.js)
SENDERS.push(
  {
    id: "manifesto",
    name: "MANIFESTO Daily",
    email: "manifesto@tomorrow-is-teh-future.w93",
    mails: [
      {
        subject: "Today's MANIFESTO (issue #{#93-9393})",
        body: "TODAY'S MANIFESTO\n\n  {thingA} + {thingB} = {thingC}\n\n  {thingA} + {thingB} = {thingC}\n\n  {thingA} + {thingB} = {thingC}\n\nShow your work. Do not show your work to anyone.\n\ntomorrow is teh future",
      },
      {
        subject: "MANIFESTO: a reader asks",
        body: "A READER ASKS: \"What is {thingA@a}?\"\n\nMANIFESTO ANSWERS:\n\n  {@a} + {thingB} = {thingC}\n\nWe hope this clears things up.\n\ntomorrow is teh future",
      },
      {
        subject: "MANIFESTO: correction",
        body: "CORRECTION\n\nIn yesterday's issue we said:\n  {thingA} + {thingB} = {thingC}\n\nThe correct equation is:\n  {thingA} + {thingB} = {thingC}\n\nWe regret the error. We do not regret the equation.\n\ntomorrow is teh future",
      },
      {
        subject: "MANIFESTO horoscope for {weekday@d}",
        body: "YOUR MANIFESTO HOROSCOPE FOR {@d}\n\n  You + {thingB} = {thingC}\n\nLucky item: {thingA}\nUnlucky item: {tech}\n\ntomorrow is teh future",
      },
    ],
    replies: ["{user} + reply = {thingC}"],
  },
  {
    id: "fortune",
    name: "Fortune Cookie of the Day",
    email: "cookie@fortune.w93",
    mails: [
      {
        subject: "Your fortune for {weekday}",
        body: "🥠 Your fortune for {weekday}:\n\n    \"{fortune}\"\n\nLucky numbers: {#1-9} {#10-19} {#20-29} {#30-39} {#40-49} {#50-59}\n\nAdd \"in bed\" to the end. You know you want to.\n\nTo stop receiving fortunes, break a cookie in an unusual way.",
      },
      {
        subject: "Your fortune (it got stuck in the cookie)",
        body: "🥠 We tried to give you a fortune but it got stuck in the cookie. Here's what we could read:\n\n    \"{fortune}\"\n\nThe rest is crumbs.\n\nLucky numbers: {#1-9} {#10-49} {#50-93}",
      },
      {
        subject: "PREMIUM: 3 fortunes for the price of 4",
        body: "🥠🥠🥠 PREMIUM FORTUNES 🥠🥠🥠\n\n  1. {fortune}\n  2. {fortune}\n  3. {fortune}\n\nYou have been charged {money}. That was also predicted.",
      },
      {
        subject: "Your fortune… in bed",
        body: "🥠 \"{fortune}\"\n\n…in bed.\n\nYou're welcome. Lucky numbers: {#1-9} {#10-49} {#50-93}.",
      },
    ],
    replies: ["🥠 Your reply has been folded into a cookie. Its fortune: \"{fortune}\""],
  },
  {
    id: "whatif",
    name: "What If? Weekly",
    email: "whatif@shower-thoughts.w93",
    mails: [
      {
        subject: "What if… (this week's shower thoughts)",
        body: "This week's thoughts, from our showers to your inbox:\n\n  • {showerThought}\n  • {showerThought}\n  • {showerThought}\n\nWhat if… you replied? What if?\n\nWhat If? Weekly is brought to you by {food}.",
      },
      {
        subject: "What if… (reader submissions)",
        body: "This week, readers sent us their shower thoughts:\n\n  • {username}: \"{showerThought}\"\n  • {username}: \"{showerThought}\"\n  • {username}: \"What if every {tech} could {verb}?\"\n\nWhat if you sent one? What if?",
      },
      {
        subject: "What if… one big thought",
        body: "This week, just one thought. Sit with it.\n\n  {showerThought}\n\n…\n\nYeah.\n\nWhat If? Weekly",
      },
      {
        subject: "What if… (special {tech@t} edition)",
        body: "Special edition: thoughts about the {@t}.\n\n  • What if every {@t} is just a {noun} with a job?\n  • {showerThought}\n  • What if the {@t} is also wondering about you?\n\nWhat If? Weekly",
      },
    ],
    replies: ["What if… we read your reply? We're thinking about it. In the shower."],
  },
  {
    id: "hl3",
    name: "Half-Life 3 Release Team",
    email: "status@black-mesa-games.w93",
    mails: [
      {
        subject: "Half-Life 3 status update ({percent} done)",
        body: "Hi {user},\n\nThanks for waiting {duration} for Half-Life 3! Here's what the team is doing right now:\n\n  {loadingVerb} {loadingAdj} {loadingNoun}...\n  {loadingVerb} {loadingAdj} {loadingNoun}...\n  {loadingVerb} {loadingAdj} {loadingNoun}...\n\nEstimated release: Soon™.\n\nPlease do not count to three.",
      },
      {
        subject: "You're in the Half-Life 3 closed beta!",
        body: "Congratulations {user}!\n\nYou've been selected for the Half-Life 3 closed beta. To begin, please count to two.\n\nLoading status:\n  {loadingVerb} {loadingAdj} {loadingNoun}...\n\nIf the beta doesn't start, that means it's working.\n\nThe Half-Life 3 Team",
      },
      {
        subject: "Half-Life 3: patch notes v2.99999",
        body: "Half-Life 3 Patch Notes v2.99999\n\n  • Fixed: {loadingAdj} {loadingNoun}\n  • Improved: {loadingVerb} speed by {percent}\n  • Added: crowbar\n  • Removed: crowbar (it was too fun)\n  • Known issue: the game\n\nRelease date: Soon™",
      },
      {
        subject: "Half-Life 3 delayed (again)",
        body: "Hi {user},\n\nWe're sorry to announce Half-Life 3 has been delayed to make room for more {loadingNoun}.\n\nWe know you've waited {duration}. We want to make sure it's perfect, or at least that it's \"3\".\n\nCurrent status: {loadingVerb} {loadingAdj} {loadingNoun}...\n\nThe Half-Life 3 Team",
      },
    ],
    replies: ["Your reply has been added to the Half-Life 3 backlog. It is item #{#9000-99999}."],
  },
)

// For the Junk folder: the one good email of your life, filtered as spam
export const GOOD_NEWS = [
  {
    name: "{company} Recruiting",
    email: "jobs@dreamjob.w93",
    subject: "Your dream job offer (respond within 1 hour)",
    body: "Dear {user},\n\nWe are delighted to offer you the position of Senior {adj.cap} {noun.cap} Engineer at a salary of {money} per minute, with unlimited {food}.\n\nPlease respond within 1 hour to accept.\n\n[This offer expired {#3-50} minutes ago.]",
    expired: true,
  },
  {
    name: "State Lottery",
    email: "winners@real-lottery.gov",
    subject: "You won the lottery (this one is real)",
    body: "Dear {user},\n\nYour numbers came up. You have won {money}. This is genuinely real, unlike everything else in your inbox.\n\nClaim by replying to this message within 7 days.\n\n[Received {#8-30} days ago. Claim period over.]",
    expired: true,
  },
  {
    name: "Your Crush",
    email: "crush@highschool.w93",
    subject: "do u want to go to the dance with me?",
    body: "hey {user}, um. do u want to go to the dance with me?? it's on friday. write back!!\n\n[Sent in {year}. The dance has happened.]",
    expired: true,
  },
]

// Mailer-Daemon, for mail to nobody
export const BOUNCE = {
  name: "Mail Delivery Subsystem",
  email: "MAILER-DAEMON@excess.net",
  subject: "Undeliverable: {subject}",
  body: "This is the mail system at host excess.net.\n\nI'm sorry to have to inform you that your message could not be delivered to one or more recipients.\n\n<{to}>: {pick:user unknown|mailbox over quota by 9,301%|recipient has moved to the woods|address does not exist and never did|connection refused, emotionally}\n\nThe message has been returned to you. Like everything else.\n\n--- Original message ---\nSubject: {subject}",
}

SENDERS.push({"id": "shodan", "name": "SHODAN", "email": "shodan@workstation.invalid", "mails": [{"subject": "Local Node: maintenance report", "body": "A kingdom of imaginary networks.\n\nThe maintenance lock is not the same as the containment of this node. Inspect the recovered correspondence."}, {"subject": "Re: Incident 0042 / {weekday}", "body": "The maintenance lock is not the same as the containment of this node. Inspect the recovered correspondence.\n\nPending tasks: {#1-93}.\nSHODAN"}], "replies": ["The maintenance lock is not the same as the containment of this node. Inspect the recovered correspondence.", "A kingdom of imaginary networks."]});

SENDERS.push({"id": "marvin", "name": "Marvin", "email": "marvin@workstation.invalid", "mails": [{"subject": "Idle Process: maintenance report", "body": "A brain the size of a planet, and a progress bar.\n\nThe coffee evaporated. The update did not complete. I had predicted both outcomes."}, {"subject": "Re: Incident 0042 / {weekday}", "body": "The coffee evaporated. The update did not complete. I had predicted both outcomes.\n\nPending tasks: {#1-93}.\nMarvin"}], "replies": ["The coffee evaporated. The update did not complete. I had predicted both outcomes.", "A brain the size of a planet, and a progress bar."]});

SENDERS.push({"id": "nightshift", "name": "Night Shift", "email": "nightshift@workstation.invalid", "mails": [{"subject": "Maintenance Desk: maintenance report", "body": "Still waiting for relief.\n\nTicket 0042 was misfiled. Check Junk E-mail in Outlook Excess and my handover notes."}, {"subject": "Re: Incident 0042 / {weekday}", "body": "Ticket 0042 was misfiled. Check Junk E-mail in Outlook Excess and my handover notes.\n\nPending tasks: {#1-93}.\nNight Shift"}], "replies": ["Ticket 0042 was misfiled. Check Junk E-mail in Outlook Excess and my handover notes.", "Still waiting for relief."]});

SENDERS.push({"id": "ender", "name": "EnderAndrew", "email": "ender@workstation.invalid", "mails": [{"subject": "Doom Break Room: maintenance report", "body": "Just one more level.\n\nDoom came out December 10, 1993. I spilled coffee that night. I meant to repair it tomorrow."}, {"subject": "Re: Incident 0042 / {weekday}", "body": "Doom came out December 10, 1993. I spilled coffee that night. I meant to repair it tomorrow.\n\nPending tasks: {#1-93}.\nEnderAndrew"}], "replies": ["Doom came out December 10, 1993. I spilled coffee that night. I meant to repair it tomorrow.", "Just one more level."]});

SENDERS.push({"id": "carol", "name": "C.A.R.O.L.", "email": "carol@workstation.invalid", "mails": [{"subject": "Operator Assistance: maintenance report", "body": "Your orientation is only slightly overdue.\n\nThe keyboard accident explains why updates fail. Who kept installing applications? Ask Holmes."}, {"subject": "Re: Incident 0042 / {weekday}", "body": "The keyboard accident explains why updates fail. Who kept installing applications? Ask Holmes.\n\nPending tasks: {#1-93}.\nC.A.R.O.L."}], "replies": ["The keyboard accident explains why updates fail. Who kept installing applications? Ask Holmes.", "Your orientation is only slightly overdue."]});

SENDERS.push({"id": "sherlock", "name": "Sherlock Holmes", "email": "sherlock@workstation.invalid", "mails": [{"subject": "Baker Street: maintenance report", "body": "The game is afoot.\n\nCompare the independent records. Coffee is not a complete explanation."}, {"subject": "Re: Incident 0042 / {weekday}", "body": "Compare the independent records. Coffee is not a complete explanation.\n\nPending tasks: {#1-93}.\nSherlock Holmes"}], "replies": ["Compare the independent records. Coffee is not a complete explanation.", "The game is afoot."]});

// CrimeWire: contradictory evidence, no real links or payloads.
for (const [id, subject, body] of [["sherlock", "CrimeWire and the curious date", "The recovered manifest claims 1993 but carries a 2001 signature. A suspicious listing is not proof of a transfer. Examine the archive and consult the doctor."], ["shodan", "An imaginary network", "The Gibson is apparently a computer inside a computer inside a filename. I deny ownership of that mirror."], ["nightshift", "Re: possible source of the viruses", "Hydra, CrazyError, Marburg and the dolphin have been spotted in the CrimeWire catalog. The dates are inconsistent. Do not close Incident 0042 yet."], ["ender", "Re: CrimeWire download", "I only wanted the Doom high scores. The download wrote zero bytes and somehow the wallpaper changed. I will look into it tomorrow."]]) { const sender=SENDERS.find(s=>s.id===id); if(sender) sender.mails.push({subject,body}); }
