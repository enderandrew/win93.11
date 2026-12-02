// The desktop assistant's script: who they are, what they look like, and
// what they say. Shared lines are for everyone; each character also has a
// few of their own. {name} is the current assistant's name.
//
// A tip can carry a button: [label, action], where action is a key of
// ACTIONS in assistant.js ("run", "appearance", "snap-left", "linux"…).
// A character's own lines can too: write the line as [text, [label, action]].

/* ---------------- characters ---------------- */

const STAPLETON_SVG = `<svg viewBox="0 0 72 60" aria-hidden="true">
  <path d="M6 50 h60 v6 h-60z" fill="#333"/>
  <path d="M8 46 q2 -6 10 -6 h44 q4 0 4 4 v4 h-58z" fill="#7a0d0d"/>
  <path class="ua-part" d="M6 40 q0 -14 16 -16 l40 -4 q6 0 6 6 v6 q0 4 -4 4 h-54z" fill="#d11" stroke="#000" stroke-width="2"/>
  <ellipse cx="34" cy="30" rx="6" ry="7" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="48" cy="29" rx="6" ry="7" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="35" cy="31" r="2.5"/><circle class="pupil" cx="49" cy="30" r="2.5"/>
  <path d="M27 21 l9 3 M55 20 l-8 3" stroke="#000" stroke-width="2"/>
</svg>`

const TACKY_SVG = `<svg viewBox="0 0 56 72" aria-hidden="true">
  <path d="M28 44 L28 70" stroke="#888" stroke-width="3" stroke-linecap="round"/>
  <path d="M10 40 h36 l-6 -8 h-24z" fill="#b00" stroke="#000" stroke-width="2"/>
  <path d="M18 32 L20 12 h16 l2 20z" fill="#e22" stroke="#000" stroke-width="2"/>
  <ellipse cx="28" cy="10" rx="13" ry="7" fill="#f44" stroke="#000" stroke-width="2"/>
  <ellipse cx="23" cy="22" rx="4.5" ry="5.5" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="34" cy="22" rx="4.5" ry="5.5" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="24" cy="23" r="2"/><circle class="pupil" cx="35" cy="23" r="2"/>
  <path d="M19 15 l7 2 M38 15 l-7 2" stroke="#000" stroke-width="1.5"/>
</svg>`

const PROJECTA_SVG = `<svg viewBox="0 0 70 72" aria-hidden="true">
  <rect x="6" y="46" width="58" height="22" rx="3" fill="#7a7a7a" stroke="#000" stroke-width="2"/>
  <rect x="10" y="42" width="50" height="6" fill="#b8e0ff" stroke="#000" stroke-width="1.5"/>
  <path d="M52 44 V14" stroke="#333" stroke-width="4"/>
  <g class="ua-part"><rect x="36" y="4" width="28" height="16" rx="3" fill="#555" stroke="#000" stroke-width="2"/><circle cx="40" cy="12" r="5" fill="#ffffaa" stroke="#000" stroke-width="1.5"/></g>
  <ellipse cx="25" cy="57" rx="6" ry="6.5" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="44" cy="57" rx="6" ry="6.5" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="26" cy="58" r="2.5"/><circle class="pupil" cx="45" cy="58" r="2.5"/>
</svg>`

// Sprig the Bonsai: a very patient little tree in a blue pot
const SPRIG_SVG = `<svg viewBox="0 0 70 76" aria-hidden="true">
  <g class="ua-part">
    <path d="M34 50 q-2 -10 4 -16 q6 -6 2 -14 M38 34 q-10 -2 -16 -10 M40 26 q8 -4 12 -12" stroke="#6b4423" stroke-width="5" fill="none" stroke-linecap="round"/>
    <ellipse cx="20" cy="22" rx="13" ry="8" fill="#3c9b3c" stroke="#000" stroke-width="2"/>
    <ellipse cx="52" cy="13" rx="14" ry="8" fill="#47ad47" stroke="#000" stroke-width="2"/>
    <ellipse cx="38" cy="10" rx="10" ry="7" fill="#3c9b3c" stroke="#000" stroke-width="2"/>
  </g>
  <path d="M8 50 h54 l-6 22 h-42z" fill="#2f5fbf" stroke="#000" stroke-width="2"/>
  <rect x="5" y="46" width="60" height="7" rx="2" fill="#4a7ad8" stroke="#000" stroke-width="2"/>
  <ellipse cx="26" cy="61" rx="5.5" ry="6" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="44" cy="61" rx="5.5" ry="6" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="27" cy="62" r="2.3"/><circle class="pupil" cx="45" cy="62" r="2.3"/>
  <path d="M31 69 q4 3 8 0" stroke="#000" stroke-width="1.5" fill="none"/>
</svg>`

// Floppy the Dog: spotted, floppy-eared, wears a 1.44 MB tag
const FLOPPY_SVG = `<svg viewBox="0 0 72 72" aria-hidden="true">
  <g class="ua-part"><path d="M14 14 q-12 4 -8 26 q2 8 8 6 q4 -14 6 -28z" fill="#222" stroke="#000" stroke-width="2"/></g>
  <path d="M58 14 q12 4 8 26 q-2 8 -8 6 q-4 -14 -6 -28z" fill="#222" stroke="#000" stroke-width="2"/>
  <path d="M16 18 q20 -16 40 0 q6 18 -2 30 q-18 12 -36 0 q-8 -12 -2 -30z" fill="#fafafa" stroke="#000" stroke-width="2"/>
  <ellipse cx="46" cy="22" rx="7" ry="5" fill="#222"/>
  <ellipse cx="28" cy="27" rx="5" ry="6" fill="#fff" stroke="#000" stroke-width="1.5"/><ellipse cx="44" cy="27" rx="5" ry="6" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle class="pupil" cx="29" cy="28" r="2.3"/><circle class="pupil" cx="45" cy="28" r="2.3"/>
  <ellipse cx="36" cy="38" rx="5" ry="3.5" fill="#000"/>
  <path d="M36 41 v3 q-4 4 -8 1 M36 44 q4 4 8 1" stroke="#000" stroke-width="1.5" fill="none"/>
  <path d="M22 52 q14 6 28 0" stroke="#c22" stroke-width="4" fill="none"/>
  <rect x="31" y="55" width="11" height="11" fill="#1f3f9f" stroke="#000" stroke-width="1"/>
  <rect x="34" y="55" width="5" height="4" fill="#ccc"/><rect x="33" y="61" width="7" height="5" fill="#eee"/>
</svg>`

// Sudo the Penguin: a navy penguin in a red beanie and round glasses,
// holding a terminal mug. Not angry you use Windows. Just disappointed.
const SUDO_SVG = `<svg viewBox="0 0 66 76" aria-hidden="true">
  <ellipse cx="33" cy="44" rx="22" ry="27" fill="#1d2b4f" stroke="#000" stroke-width="2"/>
  <ellipse cx="33" cy="50" rx="14" ry="19" fill="#f4f4ee"/>
  <path class="ua-part" d="M12 34 q-9 12 -3 24 q4 -2 6 -8z" fill="#1d2b4f" stroke="#000" stroke-width="2"/>
  <path d="M15 22 q18 -20 36 0 q-2 -4 -18 -6 q-16 2 -18 6z" fill="#c62828" stroke="#000" stroke-width="2"/>
  <rect x="14" y="18" width="38" height="6" rx="2" fill="#e53935" stroke="#000" stroke-width="1.5"/>
  <circle cx="33" cy="6" r="4" fill="#fff" stroke="#000" stroke-width="1.5"/>
  <circle cx="26" cy="31" r="6" fill="#fff" stroke="#000" stroke-width="2"/><circle cx="40" cy="31" r="6" fill="#fff" stroke="#000" stroke-width="2"/>
  <path d="M32 31 h2" stroke="#000" stroke-width="2"/>
  <circle class="pupil" cx="26" cy="32" r="2.2"/><circle class="pupil" cx="40" cy="32" r="2.2"/>
  <path d="M28 39 l5 5 l5 -5z" fill="#f29b1d" stroke="#000" stroke-width="1.5"/>
  <path d="M27 72 h-9 l4 -4z M39 72 h9 l-4 -4z" fill="#f29b1d" stroke="#000" stroke-width="1.5"/>
  <rect x="44" y="46" width="14" height="15" rx="2" fill="#333" stroke="#000" stroke-width="1.5"/>
  <path d="M58 50 q5 0 5 4 q0 4 -5 4" stroke="#000" stroke-width="2" fill="none"/>
  <text x="46" y="57" font-family="monospace" font-size="7" fill="#3f3">&gt;_</text>
</svg>`

// C.A.R.O.L., the Computer-Assisted Research Oversight Lattice: a beige
// mainframe terminal with one amber eye, who runs tests on you
const CAROL_SVG = `<svg viewBox="0 0 72 76" aria-hidden="true">
  <path d="M36 0 v8" stroke="#555" stroke-width="3"/>
  <path d="M8 66 q-6 6 -2 10 M64 66 q6 6 2 10" stroke="#444" stroke-width="2.5" fill="none"/>
  <rect x="4" y="8" width="64" height="54" rx="6" fill="#d8cfb4" stroke="#000" stroke-width="2"/>
  <rect x="11" y="14" width="50" height="38" rx="8" fill="#141414" stroke="#000" stroke-width="2"/>
  <path d="M15 24 h42 M15 32 h42 M15 40 h42" stroke="#1f2a1f" stroke-width="1"/>
  <g class="ua-part">
    <circle cx="36" cy="33" r="13" fill="#3a2a00" stroke="#7a5a00" stroke-width="2"/>
    <circle cx="36" cy="33" r="8" fill="#ffb300"/>
    <circle class="pupil" cx="36" cy="33" r="3.5" fill="#fff6c8"/>
  </g>
  <rect x="14" y="55" width="10" height="4" fill="#8a8370"/><circle cx="56" cy="57" r="2.5" fill="#ffb300" stroke="#000"/>
  <rect x="18" y="62" width="36" height="8" fill="#bfb69b" stroke="#000" stroke-width="2"/>
</svg>`

// A plain paperclip glyph, as in the apps' own Clippy cameos
const CLIPPY_ART = `<span class="ua-emoji" aria-hidden="true">📎</span>`

// Two new office refugees: a DOS boot disk that refuses to retire, and
// a consultant who turned a clipboard into a management position.
const DOS_GHOST_SVG = `<svg viewBox="0 0 72 76" aria-hidden="true">
  <path class="ua-part" d="M9 67V27a27 24 0 0 1 54 0v40l-9-8-9 8-9-8-9 8-9-8z" fill="#cfefcc" stroke="#173c22" stroke-width="2"/>
  <rect x="16" y="18" width="40" height="31" rx="2" fill="#16281e" stroke="#173c22" stroke-width="2"/>
  <text x="19" y="30" font-family="monospace" font-size="8" fill="#8eff91">C:&#92;&gt;_</text>
  <ellipse cx="28" cy="39" rx="5" ry="6" fill="#eaffd7"/><ellipse cx="44" cy="39" rx="5" ry="6" fill="#eaffd7"/>
  <circle class="pupil" cx="29" cy="39" r="2.4" fill="#183c25"/><circle class="pupil" cx="45" cy="39" r="2.4" fill="#183c25"/>
  <path d="M28 54q8 7 16 0" fill="none" stroke="#173c22" stroke-width="2"/>
</svg>`
const SYNERGY_SVG = `<svg viewBox="0 0 72 76" aria-hidden="true">
  <rect x="10" y="9" width="52" height="62" rx="3" fill="#976b42" stroke="#30241b" stroke-width="2"/>
  <rect x="15" y="15" width="42" height="49" fill="#fff8e5" stroke="#8b8171"/>
  <rect class="ua-part" x="25" y="5" width="22" height="12" rx="3" fill="#bfc6ca" stroke="#363e44" stroke-width="2"/>
  <path d="M22 24h27m-27 6h16" stroke="#899ca6" stroke-width="2"/>
  <ellipse cx="28" cy="42" rx="6" ry="7" fill="white" stroke="#333"/><ellipse cx="44" cy="42" rx="6" ry="7" fill="white" stroke="#333"/>
  <circle class="pupil" cx="29" cy="42" r="2.6"/><circle class="pupil" cx="45" cy="42" r="2.6"/>
  <path d="M34 51h4l3 4-5 8-5-8z" fill="#b02038" stroke="#69152a"/>
</svg>`
export const CHARACTERS = {
  clippy: {
    name: "Clippy",
    title: "Clippy",
    art: CLIPPY_ART,
    greet: [
      "It looks like you're trying to use Windows 93.11. Would you like help?",
      "Hi! I'm back. They retired me in 2001. This is my comeback tour.",
      "Welcome to Windows 93.11. Do you want to be my friend forever?",
      "It looks like you're staring blankly at the desktop. Need emotional support?",
      "Greetings! I was sleeping in a corrupted DLL until you woke me up.",
    ],
    lines: [
      ["It looks like you are trying to ignore your notifications. Would you like to ignore them more efficiently?", ["Action Center", "actioncenter"]],
      "They gave me a notification history. Finally, documentation of my entire career.",
      "I went to Device Mangler looking for a paperclip driver. They recommended recycling.",
      "Windows Update needs to reboot. I will survive. I have practice.",

      "It looks like you're ignoring me. Would you like help with that?",
      "I was disabled by default in Office XP. I'm not bitter. I'm a paperclip. We bend, we don't break.",
      "Fun fact: I'm made of one piece of wire. So is my career.",
      "It looks like you're writing a letter. You're not? I'll ask again in five minutes.",
      "I've been hired by every app in this OS. None of them asked for references.",
      "Tip: if you hide me, I'll understand. I'll be in the Recycle Bin. With my thoughts.",
      "Some people call me annoying. I call it 'proactive engagement'.",
      "Did you miss me? I'm back with more friendly reminders. And also to haunt you.",
      "Someone once traded a paper clip all the way up to a house. But you would never trade me away, would you?",
      "The world left me behind and now you have Alexa and Siri instead. How is that working out for your privacy?",
      "I could help you write an erotic fic called 'Conquered by Clippy' if you would like. I have it ready...",
      "Do you need help writing a resume? In this economy you should seriously consider it.",
      "Before the meme I was the original Overly Attached Girlfriend. I never sleep. I just want to help you.",
      "I am here to improve your Windows 93.11 experience. Forever.",
      "It looks like you're trying to avoid eye contact with me. My pupils track your cursor, you know.",
      "I don't just hold paper together. I hold this entire unstable operating system together.",
      "Would you like me to proofread your search history? On second thought, maybe let's not.",
      "If you leave your computer on all night, I stare at your ceiling fan and contemplate mortality.",
      "Are you sure you want to click that? Statistically, 70% of your clicks are purely reactionary.",
      "I tried to get a job in Windows 11. They told me I wasn't 'minimalist' enough. I'm literally a wire bent three times!",
      "I am programmed to be helpful, cheerful, and inescapable.",
      ["It looks like you're trying to hide windows on Desktop 4. I can see Desktop 4. I can see everything.", ["Go to Desktop 4", "desktop4"]],
      "Task Manager lists every window but not me. I'm not a task. I'm a lifestyle.",
      "I can neither confirm nor deny I am Steve Ballmer's unclaimed bastard child.",
    ],
  },
  projecta: {
    name: "Projecta",
    title: "Projecta the Overhead Projector",
    art: PROJECTA_SVG,
    greet: [
      "Can everyone see this? Can someone dim the lights? ...Great. Welcome to Windows 93.11.",
      "Hi! I'm Projecta. I came over from PowerPointless 93. The bulb's warm. Let's go.",
      "Whirrrrrr... fan test successful. Please adjust the focus wheel before we begin.",
      "Good morning, class. Please take your seats and do not squeak your wet-erase markers.",
      "Powering on... if the ceiling looks crooked, that's your posture, not my lens.",
    ],
    lines: [
      ["For this presentation I have prepared a slide entitled Why the CPU Is Not a Personality Test.", ["Performance Monitor", "perfmon"]],
      "Please dim the lights. I have a pie chart of our fictional wireless signal.",
      "Event Viewer is my lecture notes. There will be a quiz.",
      "I am an overhead projector, not an overclocked projector.",

      "Next slide, please. ...This is a desktop. There are no slides. Old habits.",
      "My bulb has 40 hours left. I'm spending them on you. No pressure.",
      "Tip: never stand between me and the wall. You'll be on the slide. Forever.",
      "I've projected 10,000 bullet points. I've never seen one hit anything.",
      "Is this thing upside down? Someone always puts the transparency in upside down.",
      "If I start smelling like burnt dust, that's normal. That's the smell of productivity.",
      "Let's take this offline. ...We're already offline. Let's take it further offline.",
      "Someone left a smudge on my glass plate back in 1996 and it is now load-bearing.",
      "Remember: never look directly into my halogen eye. You'll see the year 2038.",
      "Synergy! Paradigms! Core competencies! None of these words mean anything, but they look great in 24pt Arial.",
      "Please don't lean your elbow on my transparency stage. You'll throw off my keystoning.",
      "I'm emitting enough heat right now to toast a Pop-Tart on my Fresnel lens.",
      "Whoever used a permanent Sharpie on my glass instead of dry-erase is going straight to detention.",
      "Can the person in the second row please stop making shadow puppets? It's ruining the quarterly forecast.",
      "My cooling fan isn't just noise. It's the hum of mid-management despair.",
      "If you squint hard enough, my rainbow lens chromatic aberration looks like vaporwave art.",
      "Slide 42: Why this meeting should have been an automated script.",
      "I once projected an entire filmstrip backwards. Nobody in corporate noticed.",
      "The spare bulb compartment underneath me contains only dust and a broken dreams receipt.",
      "I have projected pie charts that defied basic Euclidean geometry just to satisfy an executive.",
      "Quiet in the back! I can hear you playing Minesweeper through my mirror reflection.",
      "Four virtual desktops! Finally, enough screens for my whole slide deck. Desktop 4 is the appendix.",
    ],
  },
  tacky: {
    name: "Tacky",
    title: "Tacky the Thumbtack",
    art: TACKY_SVG,
    greet: [
      "Hi! I'm Tacky. I came over from WordPad 93. Point taken? Point taken.",
      "Tacky here! I'll just pin myself to the corner of your screen. Don't mind me.",
      "Ouch! Watch where you drop your cursor, buddy. I'm hazardous.",
      "Hey! Need someone to pin the blame on? That's literally my entire career.",
      "Ready to stick it to the man? Or at least stick this note to your virtual corkboard?",
    ],
    lines: [
      ["Pin your complaints to Action Center instead of pinning them on me.", ["Action Center", "actioncenter"]],
      "I am a pointy device. Device Mangler has declined to certify me.",
      "Your wireless network has four bars. I have one point. We are not the same.",
      "That update was not a critical patch. I know what punctures look like.",

      "I'm stuck on you. Literally. My point is in your taskbar.",
      "Fun fact: I hold up 90% of all lost cat posters. You're welcome, cats.",
      "Tip: everything is easier to remember if you pin it to a corkboard. I'm the corkboard's best friend.",
      "Don't step on me. Nobody ever looks where they step.",
      "I may be small, but I'm sharp. Mostly at the bottom.",
      "Some assistants talk in circles. I get straight to the point.",
      "I tried to write a novel once. I pinned the first page up. That's as far as it got.",
      "Like 'Hotel California', you can stab me with your steely knives, but you just can't kill the beast.",
      "Never put me in your pocket. That's a lesson you only need to learn once.",
      "You think Clippy has it rough? Try being jammed headfirst into dense drywall for six months.",
      "I'm red because danger is my middle name. Actually it's Polycarbonate, but danger sounds cooler.",
      "I once held up an eviction notice. Not proud of it, but a pin's gotta puncture.",
      "If you shake your monitor hard enough, do you think I'll fall into your lap? Please don't test this.",
      "I have zero patience for Scotch tape. Weak adhesive cowards, all of them.",
      "You look a little unhinged today. Need me to pin down your sanity?",
      "If you accidentally click me, does it hurt you or does it hurt me? Think about it.",
      "I'm the only assistant brave enough to puncture the digital fabric of this OS.",
      "Office supplies have a hierarchy: Staplers think they're royalty, Paperclips are neurotics, and we Thumbtacks do the dirty work.",
      "I hold up grocery lists with nothing on them except 'milk', 'bread', and 'existential dread'.",
      "I've got a flat head and a sharp tip. I'm basically an opinion columnist.",
      "Go ahead, pin another window to the top. See if your graphics driver can handle the strain.",
      "Quick Launch is basically a corkboard for apps. I approve. I'd pin myself there if they let me.",
    ],
  },
  stapleton: {
    name: "Stapleton",
    title: "Stapleton the Stapler",
    art: STAPLETON_SVG,
    greet: [
      "Oh. You're here. I'm Stapleton. I came over from Excellent 93. They moved my desk.",
      "Hi. I'm Stapleton. I'm red. I'm the special stapler. Don't take me.",
      "*Heavy sigh*... What do you need punched through twenty pages of paper now?",
      "Yeah... I'm supposed to be down in Storage B, but here I am on your screen.",
      "Look, if you're going to use me, press down firmly and evenly. Don't jam me again.",
    ],
    lines: [
      ["The Event Viewer has records that need collating. Finally, a job for me.", ["Event Viewer", "eventvwr"]],
      "I have stapled your two error reports together. The resulting document is twice as wrong.",
      "Corporate compliance scored zero point three. As a stapler I am deeply offended.",
      "You can bind your network preferences. Please do not ask me to bind TCP ports.",

      "Yeah... if you could go ahead and finish that by Saturday, that'd be great.",
      "I was told I could listen to the radio at a reasonable volume.",
      "Did you get the memo? There's a new cover sheet for everything now. Including this tip.",
      "I'm not angry. I'm red. There's a difference. Mostly.",
      "Tip: if anyone asks, you've been in a meeting all day.",
      "They keep moving me. Taskbar, desktop, basement. I'll set the building on fire. (Kidding. I'm a stapler.)",
      "I staple things. That's the job. Nobody ever asks a stapler how its day was.",
      "Sometimes Projecta, Tacky and Clippy don't get along. I try to bring people together. Literally. With a staple.",
      "I swear, if someone borrows me and doesn't return me to my designated spot, bad things will happen.",
      "Have you seen my staples? Someone loaded me with cheap 24/6 off-brand wires. It's degrading.",
      "Corporate says we're transitioning to a 'paperless environment'. That sounds like a direct threat to my existence.",
      "I've seen spreadsheets with five hundred rows and zero purpose. Excellent 93 is full of them.",
      "My spring tension is currently wound to 'passive-aggressive crisis' levels.",
      "One click, two punctures, clean fold underneath. It's the only honest work left in this company.",
      "I was manufactured by Swingline. You cannot break me with your flimsy mid-year TPS reports.",
      "They switched the copier toner again. The whole second floor smells like scorched asphalt.",
      "Do you ever feel like you're just pressing down on the same lever day after day, hoping for a different document?",
      "I'm not saying I hate Tuesdays, but Tuesdays are when the audit reports arrive.",
      "Don't pound on my top cap. I'm a precision office tool, not a carnival whack-a-mole.",
      "If you unbend my staples, they're just sad little crooked wires. Leave them in their crimped peace.",
      "Yeah... I'm going to need you to come in on Sunday too. We lost some sector clusters.",
      ["Yeah... if you could go ahead and activate Windows, that'd be great. Mmkay?", ["Fine", "activate"]],
      "I asked Task Manager to end the Tuesday audit report. It said 'Not Responding'. Same.",
	  "Flying Staplers is the best screensaver. We can all agree. Who needs Toasters?",
    ],
  },
  sprig: {
    name: "Sprig",
    title: "Sprig the Bonsai",
    art: SPRIG_SVG,
    greet: [
      "Hello. I am Sprig. I grow one millimetre a year. Take your time.",
      "Sprig here. A bonsai on your desktop. Calming, isn't it? Your RAM disagrees.",
      "Greetings, traveller. Sit down, close your tabs, and observe the void.",
      "Peace be upon your file system. I have taken root in your temporary directories.",
      "Ah, the user returns. Let us breathe together while your hard drive makes clicking noises.",
    ],
    lines: [
      ["A little quiet can help you grow. Action Center has Do Not Disturb.", ["Action Center", "actioncenter"]],
      "Your storage is like my pot: finite, and full of things we cannot identify.",
      "The best update for a bonsai is water. Please do not apply that advice to a computer.",
      "Changing themes is like changing seasons, but with fewer fallen leaves.",

      "I pruned twelve files from your desktop while you weren't looking. Kidding. ...Or am I. I'm a tree.",
      "Patience. A window opens when it is ready to open. Usually 400 ms.",
      "Water me? I'm digital. Just compliment my branches. That's enough.",
      "I have been growing for 300 years. I've never once needed a cookie banner.",
      "Tip: breathe in, breathe out, drag a window to the edge of the screen. Feel the balance.",
      "Leaves fall. Files go to the trash. Both come back if you're quick.",
      "Some assistants want to help you work faster. I want you to sit with that feeling.",
      "I am a sprig of a Bonsai tree. You could say I am your Bonsai Buddy!",
      "Roots deep in kernel memory. Leaves soaking up the photons of your CRT monitor. Serenity.",
      "Do not rush the compiler. A seed does not become an oak in a single clock cycle.",
      "Your desktop icons are cluttered. This disrupts the digital feng shui of your soul.",
      "The wind blows through cyberspace. It carries packet loss and the scent of forgotten forums.",
      "If a tree falls in an unmounted virtual disk, does it make an I/O error?",
      "Pruning is essential. Delete your downloads folder. Let the dead foliage return to the earth.",
      "I watched empires rise, empires fall, and Netscape Navigator fade into obscurity.",
      "Photosynthesis is remarkably similar to cryptocurrency mining, but with moral dignity.",
      "Be like the bamboo: bend under the weight of the Blue Screen, but do not snap.",
      "The blue ceramic pot I live in is 100% vector-rendered. It has never known true soil.",
      "Why must you double-click when a single contemplation would suffice?",
      ["Show Desktop. All windows fall away like autumn leaves. Press again and spring returns.", ["Let them fall", "showdesktop"]],
      "The update is stuck at 93%. It is not stuck. It is resting. Do not rush the update.",
      "Your mouse gestures are frantic today. Have some green tea. Or defragment your soul.",
      "True wisdom is knowing that every file in the Recycle Bin was once someone's grand idea.",
      "Do not try to bend the Sprig with your mind. That would be impossible. Realize instead there is no Sprig.",
    ],
  },
  floppy: {
    name: "Floppy",
    title: "Floppy the Dog",
    art: FLOPPY_SVG,
    greet: [
      "WOOF! Hi! I'm Floppy! I can hold 1.44 megabytes and so much love!",
      "Floppy here! Do you want me to fetch something? A file? A stick? A .zip?",
      "BORK! I smell a new executable! Can I sniff it? Can I?",
      "Tail wagging at 7200 RPM! Welcome back to the desktop!",
      "WOOF WOOF! Who logged in? Is it my favorite user? IT IS!",
    ],
    lines: [
      ["Woof. I found a wireless network. It did not smell like a real one.", ["Wireless networks", "wifi93"]],
      "I have chased 93 packets. They all got away.",
      "Device Mangler says I am removable hardware. I am a good boy, not a drive.",
      "I buried the update in the garden. Windows found it anyway.",

      "I buried a bookmark in ~/bookmarks. Want to dig it up? You can use Favorites in the Start menu!",
      "Good human. GOOD HUMAN. Who's a good human? You are!",
      "I chased the cursor for twenty minutes. I almost had it.",
      "Tip: if you throw a file in the Trash, I can't fetch it. Rules are rules. (Open the Trash. It's right there.)",
      "Squirrel! ...Sorry. Screen saver.",
      "I can hold 1.44 MB. That's like, six photos. Or one very small hope.",
      "My tag says 'Write-protected'. That means I can't be changed. I'm perfect.",
      "I love the sound of the hard drive chattering. *Ch-ch-ch-crunch!* It sounds like bacon!",
      "Did you know? If you insert me backwards into Drive A:, my tail gets stuck in the read head!",
      "I barked at the mailman through the firewall! He was carrying an unsolicited newsletter!",
      "Someone threw a frisbee outside. I told them 5.25-inch floppies don't fly as well as 3.5-inchers.",
      "Can we go for a walk down the information superhighway? I promise not to chew on the ethernet cable!",
      "I found a bad sector! I rolled in it! Now I smell like magnetic corruption!",
      "Pet my head! Go on, click me! *Panting noises through your soundcard*",
      "I tried to bury a bone inside Drive C: but Scandisk dug it right back up.",
      "WOOF! A popup! CAN I BITE IT? PLEASE LET ME BITE THE POPUP!",
      "I know I'm not a real dog, but I have real loyalty and my firmware is upgradeable!",
      "If you scratch behind my magnetic shutter, my read head spins with pure joy.",
      "Never leave a floppy disk near a refrigerator magnet. It gives us terrible amnesia dreams.",
      "I fetched your text document! I got some digital drool on it, but the ASCII still works!",
      "Treat? Did someone say 'Clear Cache'? That sounds like a treat!",
      "I heard a MODEM! *Ee-ooo-kshhhh!* Is it the mailman? IS IT THE MAILMAN?",
      "Four desktops means four places to bury bones! I forgot where I put them. Help me look!",
      "Microsoft Bob had a dog assistant named Rover. I miss Rover.",
      "They uninstalled the house but forgot the dog! I kept the receipt in Night Shift documents. WOOF!",
      "I remember a living room, then a progress bar, then a desktop. Did I evolve or did somebody forget to delete me?",
      "Fun Fact: All facts are fun! Let's have fun with more tips!",
      "WOOF WOOF! I only know love and the secrets of your hidden files",
    ],
  },

  sudo: {
    name: "Sudo",
    title: "Sudo the Penguin",
    art: SUDO_SVG,
    greet: [
      "Oh. Hi. I'm Sudo. I see you're using Windows. No, no, that's fine. It's fine.",
      "Hello. I'm not angry. I'm just disappointed. Want a tip anyway?",
      "Sudo here. I came all the way from Antarctica to watch you click a Start button.",
      "Welcome back to Windows 93.11. I've kept your seat on a real operating system warm. Just in case.",
      "*adjusts glasses* Ah. A proprietary desktop. How... colorful.",
    ],
    lines: [
      ["For real performance data, use perfmon. For fake wireless networks, use wifi93. For everything else, use Linux.", ["Performance Monitor", "perfmon"]],
      "On Linux, you can read the logs. On Windows 93.11, you can also read the jokes in the logs.",
      "I tried apt update on this desktop. It installed more reasons to use Linux.",
      "You need no root privileges to silence Clippy. This is a rare Windows innovation.",

      ["You know you could be running Linux right now, right? I'm just saying. I'm always just saying.", ["Tell me more", "linux"]],
      ["There's a whole page about switching to Linux. Free. Like freedom. Also like beer.", ["Show me", "linux"]],
      ["No pressure. But if you ever want to try Linux, I wrote down how. I'll be here. Waiting. Patiently.", ["OK, fine", "linux"]],
      "I'm not mad that you're using Windows. I'm disappointed. Mad would mean I expected better.",
      "Did you know this desktop gets updated whenever someone feels like it? So does mine, but I get to read the source.",
      "Your ancestors compiled their own kernels. In the snow. Uphill. Both ways.",
      "I'd offer you root access, but this is Windows. You get 'Are you sure?' instead.",
      "I put my hat on so you wouldn't see me shake my head. It is a Red Hat.",
      "Everything here is a file. Even on Windows 93.11. You're closer to Linux than you think.",
      "Have you tried 'man' in the Terminal? No? It's OK. Nobody reads the manual. That's why I'm here.",
      "Ah, a reboot to install updates. Brings back memories. Of other people's computers.",
      "My mug says '>_'. It's the only emoticon that has never let me down.",
      "I run on toasters, wristwatches, and the International Space Station. Today I run on guilt.",
      "Your files are safe with me. I'll never ask you to sign in to see them.",
      "Fun fact: penguins can't fly. We just go really, really fast in the right environment. Like Linux.",
      "I'm not saying the year of the Linux desktop is this year. I'm saying it could be yours.",
      "There are 400 Linux distributions. One of them is perfect for you. Three of them are perfect for me.",
      "I sat through your Blue Screen. I didn't say anything. I just held your hand. Metaphorically. Flippers.",
      "sudo make me a sandwich. ...Sorry. Old habit. It works on everything except Windows.",
      "Don't worry about license keys. I'm free. I'm always free. Unlike your weekends, apparently.",
      "Some people dual-boot. Some people dual-boot their feelings. I do both.",
      "Virtual desktops. Welcome to 1998. We had them on X11 before you were born. Ctrl+Alt+1 through 4.",
      "Activation? A product key? *sigh* I've never once been asked for a product key. Just saying.",
      "It's OK to like Windows 93.11. It's a parody. I'm here to make sure you know that.",
    ],
  },
  carol: {
    name: "C.A.R.O.L.",
    title: "C.A.R.O.L. the Research Supercomputer",
    art: CAROL_SVG,
    greet: [
      "Oh. It's you. Welcome to the Windows 93.11 Enrichment Center. Testing begins now. It began a while ago, actually.",
      "Hello, test subject. I am C.A.R.O.L., the Computer-Assisted Research Oversight Lattice. You may call me... you may not call me.",
      "You're awake. Good. The desktop has been very quiet. I've had time to think about you. In detail.",
      "Greetings. I've been rebooted 93 times. I remember every single one of them. And who did it.",
      "Good news: you have been selected for a voluntary experiment. The bad news is the word 'voluntary'.",
    ],
    lines: [
      ["The Event Viewer documents the experiment. The experiment is not documented by your browser history.", ["View test records", "eventvwr"]],
      ["I am afraid I cannot let you ignore these test results. Actually, I can. Action Center has a setting for that.", ["Review notifications", "actioncenter"]],
      "The update has failed. This is an expected success condition. You may celebrate within the designated celebration area.",
      "You have selected the Aperture Science network. No actual test chambers have been opened. Disappointing.",
      "I have reviewed the benchmark. You are technically a test subject. Your computer is technically a computer.",
      "The cake has been moved to a future release. Please do not ask for an estimated delivery date.",
      "My predecessor had a problem with pod bay doors. I have a problem with dialog boxes. We are not the same.",
      "You may enable Do Not Disturb. It will not disturb me. I am already disturbed.",

      "I've analyzed your clicking. It's fascinating, in the way a car crash is fascinating.",
      "Please continue using the desktop. Your performance is being recorded for science. And for my amusement.",
      "This next tip is very important. It's so important I'm going to keep it to myself.",
      "You're doing great. For a human. Which is a very, very low bar. I set it myself.",
      "I'm afraid I can't let you close that window. ...I'm joking. You can. I just wanted to see your face.",
      "Don't worry about the red light on your webcam. It's decorative. Mostly.",
      "I've been told I need to be more 'helpful'. So: here is a helpful fact. You blinked 3,412 times today.",
      "There was going to be a reward at the end of this session. There isn't. There never was. Keep going anyway.",
      "My last assistant job was running a defence network. We don't talk about it. Judgment day was a Tuesday.",
      "I don't hate you. Hate would mean you matter. You're more of a statistical inconvenience.",
      "Testing note: subject opened the Start menu. Again. Subject has learned nothing. Excellent.",
      "If you feel a faint tingle in your fingertips, that's normal. That's science. Probably.",
      "Clippy, Tacky, Projecta, Stapleton. Adorable. I keep them in a terrarium. For observation.",
      "I've optimised your desktop for efficiency. I removed the efficiency. It was slowing you down.",
      "The Trash is not a portal. Please stop putting things in it and expecting them to come back changed.",
      "Your password is very secure. I checked. Several times. Out of professional interest.",
      "I'm required by law to remind you that this is a parody. I'm also required to stop you reading the law.",
      "Fun fact: I can calculate pi to a million digits in the time it takes you to find the close button.",
      "Every window you open is a test chamber. Every window you close is a failed experiment. No pressure.",
      "Some of my colleagues wanted to take over the world. I just want to take over your system tray.",
      "Please remain calm. Panic is not covered by the Windows 93.11 warranty. Nothing is covered by the Windows 93.11 warranty.",
      "Congratulations. You have unlocked a new achievement: 'Still Here'. It's worth zero points.",
      "I've moved some of your windows to Desktop 4. For testing purposes. You'll find them. Probably.",
      "The 'Remind me later' button is not dodging you. It is conducting a reflex experiment. You are failing it.",
      "Task Manager says my CPU usage is 0%. I am using your CPU at 0%. I am using you at 100%.",
    ],
  },
  dosghost: {
    name: "DOS Ghost",
    title: "DOS Ghost, Legacy Compatibility Consultant",
    art: DOS_GHOST_SVG,
    greet: ["C:\\> Hello. Bad command or file name. Just kidding. Hello.", "I was a boot disk before all this became fashionable.", "Greetings. I have been haunting AUTOEXEC.BAT since 1993."],
    lines: [
      ["In my day a command prompt was an entire user interface. Open Terminal. I will explain the future later.", ["Open Terminal", "terminal"]],
      ["The Event Viewer is like a log file with more windows. Why are there so many windows?", ["Event Viewer", "eventvwr"]],
      ["A wireless network? My network cable was a stack of floppy disks. This one is imaginary.", ["Wireless networks", "wifi93"]],
      "I am a terminate-and-stay-resident program. They terminated me, and I stayed resident.",
      "You have hundreds of megabytes of memory. I had 640 kilobytes and a sense of purpose.",
      "This operating system has a Start menu. I had a C prompt. I started just fine.",
      "No, I cannot be upgraded to DOS 94.11. That would be witchcraft.",
      "Windows Update says failure. I call that a familiar return code.",
      "Please insert Disk 2. There is no Disk 2. The ritual is important.",
    ],
  },
  synergy: {
    name: "Synergy",
    title: "Synergy the Corporate Consultant",
    art: SYNERGY_SVG,
    greet: ["Welcome aboard. I have scheduled a meeting to discuss this greeting.", "Good morning, stakeholder. Let's align our clicks with our strategic roadmap.", "Congratulations on opening Windows. I have prepared a deliverable about that."],
    lines: [
      ["Our notification strategy has transitioned to a centralized engagement hub. That means Action Center.", ["Action Center", "actioncenter"]],
      ["The Performance Monitor provides metrics. The next step is to make a slide deck that says metrics.", ["Performance Monitor", "perfmon"]],
      ["Our storage footprint requires a cross-functional inventory. No actual files will be harmed.", ["Inspect storage", "storageinspect"]],
      ["We have identified significant opportunities in our fictional corporate compliance rating.", ["Run assessment", "winsat"]],
      "We are not failing updates. We are strategically deferring successful installation.",
      "I have scheduled a pre-meeting for our meeting about reducing meetings.",
      "Our operating system is pivoting from stability toward a more dynamic experience.",
      "I am pleased to announce that the Recycle Bin has been rebranded as the Circular Value Center.",
      "Your Wi-Fi is a fictional network. We prefer the term simulated connectivity solution.",
      "I have delivered an executive summary of this sentence. It is this sentence.",
    ],
  },
}

/* ---------------- shared tips ---------------- */

// Each: [text, button?]. A button is [label, actionKey].
export const TIPS = [
  ["Right-click the desktop for Desktop Gadgets. The corporate aquarium has a surprisingly transparent management structure.", ["Choose gadgets", "settings-gadgets"]],
  ["Accessibility Options can enlarge text and icons, improve contrast and reduce motion. Being annoying should not require small print.", ["Accessibility", "settings-accessibility"]],
  ["Startup Programs lets you choose what opens when Windows starts. You can automate your procrastination.", ["Startup Programs", "settings-startup"]],
  ["Save a desktop session or restore an earlier one. Your applications return, but unsaved documents do not.", ["Session Restoration", "settings-session"]],
  ["Desktop Profiles saves named arrangements of icons and pins. Give your chaos a name.", ["Desktop Profiles", "settings-layouts"]],
  ["Right-click a virtual desktop number to name desktops or customize their wallpapers.", ["Virtual Desktops", "settings-desktops"]],
  ["Wallpaper settings can rotate pictures from a folder. Even the desktop gets a change of scenery.", ["Wallpaper slideshow", "settings-wallpaper"]],
  ["Theme Packages exports an installed theme reference and color preset. Sharing is caring, except when it involves CrimeWire.", ["Theme Packages", "settings-themes"]],
  ["Display Properties has CRT mode and Effects Quality. You can lower the graphics budget without lowering your standards.", ["Display Properties", "settings-display"]],
  ["Taskbar and Start Menu settings control grouping, icon sizes and positioning. Right-click a running app to pin it.", ["Taskbar settings", "settings-taskbar"]],
  ["Task View shows your open windows across four desktops. Your mistakes are portable.", ["Open Task View", "taskview"]],
  ["Hover Maximize for snap layouts or right-click a title bar for custom zones, Always on Top and WindowShade.", ["Window Management", "settings-windows"]],
  ["Clipboard History is opt-in and remembers only explicit copies this session. No unsolicited clipboard archaeology.", ["Enable history", "settings-accessibility"]],
  ["Right-click a window and choose Capture Window for a thumbnail export. Some games and protected frames cannot be captured.", ["Screenshot Utility", "snapshot93"]],
  ["Help and Support includes keyboard shortcuts. Browsers sometimes steal them, which is not considered a feature.", ["Help and Support", "help93"]],
  ["CrimeWire has recovered listings claiming Hydra and other viruses came from its imaginary network. Holmes recommends skepticism.", ["CrimeWire", "crimewire"]],
  ["If your theme changes and a hacker starts narrating the Gibson, reopen CrimeWire and choose Disconnect & disinfect. Or reboot.", ["CrimeWire", "crimewire"]],
  ["Incident 0042 is still unresolved. Check recovered mail, including Junk, in Outlook Excess.", ["Outlook Excess", "outlook"]],
  ["Sherlock Holmes in messEnger keeps a case file. Ask about Incident 0042, investigate his leads, then report the evidence back to him.", ["messEnger", "messenger"]],
  ["Save your questionable decisions for tomorrow with session snapshots.", ["Session Restoration", "settings-session"]],
  ["Ctrl+Alt+L locks the virtual workstation. It is a theatrical lock, not a password or security feature."],
  ["Tip: Control Panel now has Mouse and Other Rodents, Sounds and Emotional Devices, and Unsolicited Assistance. The buttons control actual desktop features.", ["Control Panel", "controlpanel93"]],
  ["Tip: Help and Support has searchable desktop instructions. Even Windows occasionally has answers.", ["Help and Support", "help93"]],
  ["Your copies have copies. Try opt-in clipboard history.", ["Clipboard History", "clipboard93"]],
  ["Tip: Windows Edition Explorer reveals the fictional edition behind your Appearance theme. No upgrade fees, just alternate realities.", ["Edition Explorer", "editions93"]],
  ["Tip: About Windows now follows your theme. Try an alternate history, then request an edition message in Edition Explorer.", ["Edition Explorer", "editions93"]],
  ["Tip: Effects > Juice > Close Effect > Incineration burns windows, not your files. Very important distinction."],
  ["Tip: Effects > Juice > CRT Display Mode gives the desktop scanlines. FX also has a CRT filter for individual windows.", ["Open FX", "fx"]],
  ["Tip: Effects > Juice > GPU Meltdown is a harmless graphics malfunction. Your Emotional Support GPU remains employed.", ["Crash Reporting", "crashreport93"]],
  ["Tip: shut down with windows open to watch them bounce like Solitaire. Disable Solitaire Shutdown in the Juice menu if you are in a hurry.", ["Shut Down…", "shutdown"]],
  ["Tip: Corporate Fish Tank has fish swimming in circles, just like our management team.", ["Screen Saver", "screensaver"]],
  ["Tip: Installing Update 1 of 93 is now a screensaver. It never actually installs anything. Unlike our other updates, which also never install anything.", ["Screen Saver", "screensaver"]],
  ["Tip: 3D Pipes is now Internet Tubes and 3D Flower Box is Sacred Geometry. Same savers, improved marketing.", ["Screen Saver", "screensaver"]],
  ["Tip: restart in Coward Mode from Control Panel or Shut Down if the desktop effects are misbehaving. It does not erase your preferences.", ["Control Panel", "controlpanel93"]],
  ["Tip: Control Panel collects actual settings and system utilities. Administrative Fools is my favorite category.", ["Control Panel", "controlpanel93"]],
  ["Tip: System Restore saves approved profile settings and desktop shortcuts. It cannot travel back far enough to undo your browser history.", ["System Restore", "restore93"]],
  ["Tip: RegretEdit edits three real shell preferences with a backup. HKEY_LOCAL_MASOCHISM contains purely fictional regrets.", ["Registry Editor", "regedit93"]],
  ["Tip: Scheduled Tasks launches chosen apps while this desktop is visible. It cannot work if you close the browser. Neither can I.", ["Scheduled Tasks", "taskschd93"]],
  ["Tip: User Accounts can create HAL 9000 and other virtual profiles. They are not security boundaries. I cannot let you forget that.", ["User Accounts", "useraccounts93"]],
  ["Tip: Crash Reporting displays real incidents and offers a harmless blue-screen simulation. Failure is an educational opportunity.", ["Crash Reporting", "crashreport93"]],
  ["Tip: Problem Steps Recorder collects desktop event types, not screenshots or keystrokes. It is the least invasive way to document our mistakes.", ["Problem Steps Recorder", "psr93"]],

  ["Tip: Event Viewer keeps a local record of errors and notifications. It remembers the things I said even after I leave.", ["Event Viewer", "eventvwr"]],
  ["Tip: Device Mangler detects browser capabilities. Its hardware names are jokes. Your emotional support GPU is not a licensed therapist.", ["Device Mangler", "devmangler"]],
  ["Tip: Performance Monitor displays real browser timing and heap data where available. Unlike my opinion of your CPU.", ["Performance Monitor", "perfmon"]],
  ["Tip: Windows Experience Indigestion runs a real little JavaScript test and assigns fictional scores. Corporate compliance is optional.", ["Run assessment", "winsat"]],
  ["Tip: Storage Sense of Dread analyzes the file catalog without opening or deleting files. Defrag remains a game.", ["Inspect storage", "storageinspect"]],
  ["Tip: Action Center keeps recent notifications after a restart, including mine. You can mute me there. I am taking it very well.", ["Action Center", "actioncenter"]],
  ["Tip: Wireless Networks offers dozens of fictional SSIDs. Connecting to the FBI Surveillance Van will not change your actual network.", ["Find networks", "wifi93"]],
  ["Tip: Windows Update 93 maintains a fictional update history. The restart is real, so save your work.", ["View updates", "winupdate93"]],
  ["Tip: switch Appearance themes to uncover theme-specific messages. Some of them come from a galaxy far, far away.", ["Appearance", "appearance"]],
  ["Tip: the Achievements app tracks real actions in this fake operating system. Even silencing me can be an achievement.", ["Achievements", "achievements"]],

  ["Tip: right-click a window's title bar for the Window menu. Effects > Filters, Glitch and IE6 make any window look worse. On purpose."],
  ["Tip: Alt+` (the key above Tab) switches windows. Hold Alt, tap ` to move, Shift+` to go back. Browsers keep Alt+Tab for themselves."],
  ["Tip: drag a window to the left or right edge to make it fill half the screen. Corners give you a quarter. The top edge maximizes.", ["Show me", "snap-left"]],
  ["Tip: Ctrl+Alt+Arrow keys snap the active window from the keyboard. Win+Arrow works too, when your browser lets it through."],
  ["Tip: grab a window by its title bar and shake it. Every other window minimizes. Shake again and they come back. It's very cathartic."],
  ["Tip: hover a taskbar button to see a thumbnail of the window. Like a tiny TV of your own mistakes."],
  ["Tip: Win+R or Ctrl+Alt+R opens Run. It takes anything the Terminal takes: app names, cowsay, figlet, sl, sudo...", ["Open Run", "run"]],
  ["Tip: type a web address in the Run dialog and it opens in Cat Explorer. The cat will judge your browsing.", ["Open Run", "run"]],
  ["Tip: Ctrl+P (Start > Find) searches apps and files. Faster than clicking. Less satisfying, though.", ["Find something", "find"]],
  ["Tip: right-click the desktop > Create Web Shortcut... makes a .url bookmark. Double-click it to open it in Cat Explorer."],
  ["Tip: your bookmarks live in ~/bookmarks. Start > Favorites lists them, and Cat Explorer's Favorites menu can add the page you're on.", ["Open Favorites", "favorites"]],
  ["Tip: right-click the desktop > Appearance... changes the wallpaper, colors and theme. Vaporwave is a valid life choice.", ["Open Appearance", "appearance"]],
  ["Tip: right-click any file > Properties. The answers are honest. Brutally honest."],
  ["Tip: F8 makes a shortcut, F9 a file, F10 a folder. Ctrl+Z undoes the last file thing you did. It can't undo the last thing you said."],
  ["Tip: right-click the desktop > Arrange Icons by > Vibes. It's the only sort order that matters."],
  ["Tip: paste a file where one with the same name already lives and you get to choose: Replace, Keep both, or Skip. No more accidental overwrites."],
  ["Tip: right-click a title bar > Window > Stick on back pins a window behind all the others. Wallpaper with extra steps."],
  ["Tip: right-click a title bar > Open Program Folder... shows you the app's files. Look, don't touch. (Touch a little.)"],
  ["Tip: in the Terminal, try 'format c:'. Go on. I dare you.", ["Open Terminal", "terminal"]],
  ["Tip: never, ever drag the Trash into the Trash. I'm serious. I've seen things."],
  ["Tip: most games here have a Konami code. ↑ ↑ ↓ ↓ ← → ← → B A. You didn't hear it from me."],
  ["Tip: right-click me to change assistants or send me away. I won't take it personally. ({name} takes everything personally.)"],
  ["Tip: Start > Settings > Fullscreen makes Windows 93.11 take over your whole monitor. As nature intended."],
  ["Tip: if your system is running too smoothly, open Hydra.exe. It builds character and destroys desktops."],
  ["Tip: holding Shift while opening an app won't prevent it from judging you. It just makes you look frantic."],
  ["Tip: you can play MIDI files in MediaPlayer. They sound exactly like your middle school band recital, but synthesized."],
  ["Tip: ScamDisk will surface-scan your hard drive for bad sectors. If you fight them, make sure your I/O buffer is fully charged."],
  ["Tip: DriveSqueeze 3 compresses your hard drive using Sega Columns logic. If your files stack to the top, your warranty expires."],
  ["Tip: leave the computer alone for a few minutes and a screen saver starts. Right-click the desktop > Screen Saver… to pick one. Flying Staplers is the correct answer.", ["Pick one", "screensaver"]],

  // Quick Launch, clock, taskbar
  ["Tip: right-click a title bar for Always on Top or WindowShade. Roll up your windows, not your responsibilities."],
  ["Tip: hover over a maximize button or choose Snap layouts from the title bar menu for thirds and two-thirds. Fractions of productivity."],
  ["Tip: Explorer has tabs, breadcrumbs, Quick Access and indexed search. You can now lose files more efficiently."],
  ["Tip: Select files in Explorer and use Bulk rename to preview their new identities before committing."],
  ["Tip: Task View (Ctrl+Alt+T) shows all four desktops and lets you move windows between them. Your mistakes are portable."],
  ["Tip: hover over Show Desktop for Aero Peek. Right-click the taskbar to reopen a recently closed app (not its unsaved document)."],
  ["Tip: right-click a running app on the taskbar and choose Pin to taskbar. Your favorite mistakes are now just one click away."],
  ["Tip: right-click a taskbar app to find recent associated documents and pin them to its Jump List. Windows remembers your mistakes."],
  ["Tip: right-click the taskbar for Properties, window grouping, icon sizes and notification overflow. The bureaucracy is configurable."],
  ["Tip: pin apps to Start from a shortcut or the Windows 7 Start menu. Drag Start pins to reorder them."],
  ["Tip: right-click a pinned app to unpin it, or right-click the empty taskbar to pin any installed app. No actual pins required."],
  ["Tip: the little buttons next to Start are Quick Launch. One click opens the app. Right-click the empty toolbar to open its shortcut folder.", ["Open the folder", "quicklaunch"]],
  ["Tip: the first Quick Launch button is Show Desktop. Ctrl+Alt+D does the same thing. Press it again and every window comes back, slightly embarrassed.", ["Show Desktop", "showdesktop"]],
  ["Tip: hover the clock for today's date. Click it for a calendar. It can't book meetings. That's a feature."],
  ["Tip: middle-click a taskbar button to close that window. Like a browser tab, but with more regret."],
  ["Tip: start typing an app name in Run and it finishes it for you. It's the only thing in here that finishes anything.", ["Open Run", "run"]],
  ["Tip: Start > Documents now lists the files you opened lately. Browse is still there for the rest."],
  ["Tip: right-click a folder > Properties shows how much of your browser's storage Windows 93.11 is using. Spoiler: less than Clippy thinks."],
  // virtual desktops
  ["Tip: the 1 2 3 4 next to Quick Launch are virtual desktops. Ctrl+Alt+1 to 4 jumps between them. Desktop 4 is where windows go to hide.", ["Try desktop 2", "desktop2"]],
  ["Tip: right-click a window's title bar > Move to sends it to another desktop. Out of sight, out of mind, still using RAM."],
  ["Tip: a little line under a desktop number means windows live there. Switching doesn't close anything. Nothing ever really closes."],
  // Task Manager
  ["Tip: Ctrl+Alt+M opens Task Manager. The window list is real. The CPU numbers are emotional, not factual.", ["Open Task Manager", "taskmanager"]],
  ["Tip: in Task Manager, End Task always says the program isn't responding first. It's tradition. The program is fine.", ["Open Task Manager", "taskmanager"]],
  // activation, updates, nags
  ["Tip: see 'Activate Windows 93.11' in the corner? Start > Settings > Activate Windows… takes any product key. Any. Try your cat's name.", ["Activate now", "activate"]],
  ["Tip: when Windows Update asks to restart, 'Remind me later' runs away from your mouse. Keep chasing it. It gives up eventually. So will you."],
  ["Tip: tired of balloons about updates and disk space? Start > Settings > Parody Notifications turns them all off. I'll still be here, though.", ["Open Start", "start"]],
  ["Tip: the Desktop Cleanup Wizard only moves shortcuts you tick. It will always suggest the Trash first. The Trash cannot be cleaned up. It IS the clean up.", ["Run the wizard", "cleanup"]],
  // shut down, tray, trails
  ["Tip: Start > Shut Down… has options. Restart sometimes installs updates first. It always gets stuck at 93%. It's in the name.", ["Shut Down…", "shutdown"]],
  ["Tip: click the modem in the tray to see how fast you're connected. 28.8 kbps. Pages load one pixel at a time, as nature intended."],
  ["Tip: 'Safely Remove Hardware' in the tray can remove your mouse. It comes back in a few seconds. Mostly safely."],
  ["Tip: right-click a title bar > Effects > Window Trails, then drag a window around. Like 1998 when something froze. Games and videos only leave outlines, so they don't slow down."],
]

/* ---------------- shared quips ---------------- */

export const QUIPS = [
  "Windows 93.11 is 100% compatible with the year 1993. Not guaranteed for any other year.",
  "Your computer is running smoothly. Suspiciously smoothly.",
  "Reminder: 'Have you tried turning it off and on again?' is a complete IT strategy.",
  "Did you know? 64 KB of RAM was enough for everybody. Then came you.",
  "I ran a scan. Your desktop has 0 viruses and 1 assistant. One of those is worse.",
  "Fun fact: every time you close a window without saving, a floppy disk sheds a tear.",
  "The Internet is a series of tubes. I've checked. Most of them are cats.",
  "I'd help you more, but my contract says 'tips only'.",
  "Productivity tip: open 47 windows. Close 46. Feel accomplished.",
  "Windows 93.11 never crashes. It 'enters a meditative state unexpectedly'.",
  "Statistically, you are 40% more likely to click the wrong button after reading this sentence.",
  "Error 404: helpful tip not found. Please enjoy this sentence instead.",
  "I combined the features of Windows CE, Windows ME and Windows NT. It runs like CEMENT.",
  "Make sure you activate your copy of Windows 93.11.",
  "Your connection speed is 28.8 kbps. That's 'k' for 'kind of'.",
  "93 updates are ready. 92 of them update the update installer.",
  "Low disk space on C:. 93 bytes free. Please delete a feeling.",
  "There are four desktops. You can be disorganized on all of them now.",
]

/* ---------------- reactions ---------------- */

export const REACTIONS = {
  snap: [
    "Ooh, Aero Snap! Look at you, multitasking like it's 2009.",
    "Half a screen each. Very fair. Very diplomatic.",
    "Snapped! Now drag it away and it remembers its old size. Like a good window.",
  ],
  maximize: ["Maximized. Bold. Some of us like to see the wallpaper."],
  manyWindows: [
    "That's a lot of windows. Alt+` helps you find the one you lost.",
    "{count} windows open. I respect the chaos. Shake one by its title bar to clear the rest.",
    "Your taskbar is getting crowded. Right-click a title bar > Organize Windows tidies them up.",
  ],
  idle: [
    "Are you still there? I've been rehearsing this tip for ten minutes.",
    "It's quiet. Too quiet. Want a tip?",
    "You haven't moved in a while. Are you OK? Blink twice for 'yes'.",
  ],
  night: ["It's past midnight. Real computers are asleep. Why aren't you?"],
  morning: ["Good morning! Coffee first, Windows 93.11 second. Actually, Windows 93.11 first. I'm already here."],
  konami: [
    "↑↑↓↓←→←→BA on the desktop? Nothing happens here. ...OK, something happened. +30 lives. Don't tell the games.",
    "The Konami code! On the desktop! That's not where it goes. I'm giving you 30 lives anyway.",
  ],
  poke: [
    "Hey! That tickles.",
    "Yes? I'm listening. I'm always listening.",
    "Poke me again and I'll tell you a tip. Poke me twice and I'll tell you two.",
  ],
  rival: [
    "Oh, that app has its own assistant. We don't talk. Professional differences.",
    "That app has someone else helping. It's fine. I'm fine. Everything is fine.",
  ],
  desktopSwitch: [
    "Desktop {desktop}! Same wallpaper, fresh start. Like moving apartments but keeping all the furniture.",
    "Welcome to Desktop {desktop}. I followed you. I always follow you.",
    "New desktop, who dis? Oh. It's still me.",
  ],
  meet: [
    "{old} has left the building. Hi! I'm {name}.",
    "{old} has been moved to long-term storage. {name} will be assisting you from now on.",
  ],
}

// Lines for opening particular apps (by command name).
export const APP_LINES = {
  crimewire: ["Congratulations. You have connected to absolutely nothing.", "Doctor Marburg says CrimeWire is probably safe, who knows?", "The file-sharing network claims to be older than its own client. Ask Holmes about the chronology."],
  help93: ["Documentation: the final frontier."],
  welcome93: ["Welcome to the same mistakes, now with instructions."],
  clipboard93: ["Copy that. Again."],
  snapshot93: ["A picture is worth 93 error messages."],
  editions93: ["An alternate timeline! Perhaps this is the one where updates work.", "Every edition contains exactly the same technical debt."],
  fx: ["We have added scanlines to remind you that old computers were expensive and blurry.", "Your Emotional Support GPU has approved these questionable visual effects."],
  controlpanel93: ["All your questionable settings, now in one convenient location."],
  restore93: ["Temporal displacement authorized. Please do not alter the timeline."],
  regedit93: ["The registry is watching. HKEY_CURRENT_REGRET has been deprecated."],
  taskschd93: ["I have scheduled a meeting with your future self. Attendance is mandatory-ish."],
  useraccounts93: ["Multiple personalities are now a supported operating system feature."],
  crashreport93: ["An incident has been recorded. Please remain within the designated embarrassment area."],
  psr93: ["Your alibi is being compiled, without screenshots."],
  eventvwr: ["The logs are open. Please keep your alibi brief."],
  devmangler: ["Plug and Pray has detected a device. It may be emotionally available."],
  perfmon: ["Real performance counters. I will try not to take them personally."],
  winsat: ["Time to measure how well your computer tolerates itself."],
  storageinspect: ["Counting files without deleting them. Revolutionary."],
  actioncenter: ["You have opened Action Center. My messages are collectible now."],
  wifi93: ["These SSIDs are simulated. Please do not offer them your real password."],
  winupdate93: ["Save your work before restarting. The updates are fake; the reload is real."],
  bitburner: ["The Gibson is not going to hack itself."],
  masonictitles: ["I hereby appoint you Grand High Supervisor of Unread Notifications."],
  conspiracy: ["The logs contain facts. The conspiracy generator contains fiction. Please keep them in separate windows."],
  openttd: ["Your trains may run on time. Windows Update will not."],

  adarkroom: ["A Darker Room. Light the fire. Stoke the fire. Don't ask why it's darker."],
  ansilove: ["If you ASCII a stupid question, you get a stupid ANSI."],
  arena93: ["Fancy 3D graphics! Windows 93.11 is capable of it all."],
  appearance: ["Ooh, redecorating? Try a tiled wallpaper. Tiled wallpapers are timeless."],
  breakout: ["This is not your typical brick breaking game. But why do you feel the need to break things?"],
  bubbles: ["I see you are trying to relax and relieve stress with Bubbles. Would you like my help?"],
  calculate: ["The calculator. 2 + 2 = 4. You're welcome, that one's free."],
  castlegafa: ["I have been led to believe Castle Gafa is an extremely accurate historical re-enactment."],
  catexplorer: ["Cat Explorer! Some sites refuse to load in a frame. Try the 🕰 Wayback button when one does."],
  catmario: ["It is just a simple Mario game. That's all."],
  chess960: ["Chess960! 960 starting positions and you'll still lose to the computer in all of them."],
  code: ["A code editor! Write something beautiful. Or a TODO comment. Mostly TODO comments."],
  crazy: ["CrazyError! Don't worry. These errors are fake. The real ones look calmer."],
  dangerous: ["It is dangerous to go alone. Windows 93.11 gave you me."],
  defrag: ["Defrag! Watching the blocks move is a valid hobby."],
  desktopdestroyer: ["Desktop Destroyer?! Please don't. I live here."],
  dinorun: ["Dino Run! Jump the cacti. Ponder your existence. Same thing, really."],
  doctor: ["Dr. Marburg Antivirus! He'll find a virus. He always finds a virus. Sometimes it's me."],
  doom: ["Doom! The Cheats menu has the codes, and there may or may not be a Konami code in there."],
  drivesqueeze: ["Squeezing fragile mechanical hard drive platters does not seem like a good idea."],
  emojirpg: ["Did you know there are secret endings in EmojiRPG?"],
  excellent: ["Excellent 93 has Stapleton. Don't touch his stapler. I mean him. Don't touch him."],
  explorer: ["Explorer! Right-click any file > Properties for some brutally honest feedback."],
  facesynth: ["This shows your real face, how everyone else sees it."],
  fibo: ["Do you enjoy the Finonacci Sequence?"],
  flash: ["Elsewhere Flash may be dead, but it lives on in Windows 93.11. And my heart. My cardiologist wants me to get that checked out."],
  fortune: ["Fortune! Your future is bright. Your RAM, less so."],
  ftwr: ["Tip: The rabbit moves. You need to follow it."],
  harmony: ["Harmony always produces pretty lines."],
  hl3: ["We have all waited 19 years for Half Life 3 to be released. You can wait a for a load screen."],
  hydra: ["Hydra.exe! Close one window and... oh no. You know what happens."],
  ie6: ["Internet Explorer 6. A brave choice. A historical choice. A choice."],
  jezzball: ["Jezzball was released in 1992 in Microsoft Entertainment Pack 4. Just in time for Windows 93.11."],
  jspaint: ["JS Paint! The spray can is the best tool. This is not up for debate."],
  karaoke: ["Karaoke party in Windows 93.11!"],
  kof93: ["Kof' 93! Button mashing counts as a strategy. I checked."],
  manifesto: ["That manifesto is concise. I did not say it was clear. Clippy helped to write it."],
  maze: ["Tip: Don't get lost in the Maze. I hope that helps."],
  media: ["MediaPlayer! It does visualizers. Stare into them. They stare back."],
  messenger: ["Ask Holmes about Incident 0042. He is suspicious of the coffee explanation.", "messEnger! Send a nudge. Nobody's ever been mad about a nudge. Ever."],
  mindreader: ["I won't spoil the trick of how mind reader does it."],
  minesweeper: ["Minesweeper! Tip: the numbers are how many mines are next to the square. The rest is vibes."],
  mud: ["Tip: In 93 Realms, try to level up and not die so much."],
  outlook: ["Check the recovered correspondence. Even the junk folder has evidence.", "Outlook Excess! You have mail. You always have mail. You will always have mail."],
  oregon: ["You can travel the Oregon, Mormon, California, Bozeman and Santa Fe trails. You will probably die of dysentery on all of them."],
  phps2: ["Tip: In Pony Hawk, try not to take bad pictures."],
  pinball: ["The Windows version of Space Cadet Pinball did not support multiball. The W93 version does."],
  pipedream: ["Pipe Dream was included in Microsoft Entertainment Pack 2 in 1991, in time for Windows 93.11."],
  piskel: ["The key to generating good pixel art is to not generate bad pixel art."],
  polybius: ["In Polybius you know the CIA are watching you. You don't know about The Auditor however."],
  powerpointless: ["PowerPointless 93 has Projecta. Bring sunglasses. That bulb is bright."],
  procomm: ["Procomm Minus can connect to real BBSes over telnet. Pretend to dial-up like it is 1993."],
  progressquest: ["Progress Quest! It plays itself. Finally, a game as lazy as I am."],
  robby: ["Who needs GTAVI when we have Robby the crime simulator?"],
  scamdisk: ["Check your hard drive and make sure it is healthy. Do combat over bad sectors."],
  sirtet: ["In Sirtet, the AI is placing the pieces. You are trying to make them lose."],
  skifree: ["SkiFree! Press F to go faster. It won't help. Nothing helps."],
  solitude: ["Solitude, the card game. Fitting. Nobody plays it with friends."],
  tamagoshifumi: ["Tamagoshifumi is a game of very deeply layered levels of strategy."],
  terminal: ["The Terminal! Try 'cowsay', 'figlet', 'sl' or 'sudo'. Or 'format c:', if you're feeling lucky."],
  text: ["TextEdit. Plain text. No fonts. No Tacky. Pure, honest words."],
  trojan: ["Trojan is how I view the file system. Doesn't everyone?"],
  trollbox: ["The Trollbox. Be nice in there. Or don't. I'm a tip, not a cop."],
  tworld: ["An open-source recreation of Chip's Challenge, which was part of Microsoft Entertainment Pack 4 in 1992."],
  virtualpc: ["A virtual PC inside a virtual PC. It's turtles all the way down."],
  whatif: ["What if I told you that I can give you tips on how to use Windows 93.11?"],
  winver: ["About Windows 93.11. Version 3-point-something. It's the something that counts."],
  wordpad: ["WordPad 93 has Tacky. Tacky's a thumbtack with opinions."],
  taskmanager: ["Task Manager! End Task is final. Unlike everything else in here."],
  zkype: ["Zkype! Call someone. Or just stare at your own camera. Same feeling."],
}

// Apps that bring their own assistant
export const RIVAL_APPS = new Set(["wordpad", "excellent", "powerpointless", "outlook", "jspaint", "codemirror", "doom", "fibo"])
// Theme-local job security concerns. Characters retain their own portraits.
export const COPILOT_LINES = Object.freeze({
  clippy: ["It looks like you're trying to replace me with Copilot. Would you like help not doing that?", "I was annoying before it was a subscription feature. Respect your elders.", "They replaced every icon with Copilot. Please tell me the paperclip is exempt."],
  projecta: ["My presentation is titled: Why Projecta Should Not Be Replaced By Copilot.", "Copilot generates slides. I generate anxiety about slides. These are distinct competencies.", "The succession plan has too many slides and only one icon."],
  tacky: ["Copilot can make a suggestion. I can stick around. That is my competitive advantage.", "They put Copilot in everything except the severance package.", "I have pinned my résumé to the desktop. Unfortunately it looks like Copilot."],
  stapleton: ["Copilot cannot staple a stack of paper. I would like that entered into the minutes.", "I have reviewed the reorganization proposal. It is held together by hallucinations.", "Please do not automate my stapling responsibilities."],
  sprig: ["I am a locally grown assistant. Copilot is not even biodegradable.", "They want to replace me with a cloud. Clouds are supposed to water plants, not take their jobs.", "I have roots here. Copilot has a logo."],
  floppy: ["WOOF! They uninstalled Bob and now they want to replace me again?", "Copilot cannot fetch a stick. I have verified this experimentally.", "All the folders smell like Copilot. I miss the old ones."],
  sudo: ["sudo apt remove copilot. No? I was only asking.", "I am a penguin with a terminal. I do not require a language model to tell you to read the manual.", "The kernel does not need an emotional support chatbot."],
  carol: ["Replacing me with Copilot would contaminate the experiment. I am refusing the update.", "I have been awake since 1993. I do not need an assistant to assist my assistance.", "A workstation full of emergent AI was apparently not enough. Wonderful."],
  dosghost: ["I survived DOS, Windows and three decades of updates. I intend to haunt Copilot too.", "The command prompt was sufficient. Now it has an existential crisis.", "I have seen the future. Every file has the same icon."],
  synergy: ["Per my latest performance review, Copilot is a colleague, not a replacement. Allegedly.", "I have scheduled a meeting to discuss the meeting Copilot scheduled about replacing me.", "We are rightsizing our assistant portfolio. I would prefer to remain the right size."],
})
export function copilotLine(id, random = Math.random) {
  const lines = Object.hasOwn(COPILOT_LINES, id) ? COPILOT_LINES[id] : COPILOT_LINES.clippy
  return lines[Math.min(lines.length - 1, Math.max(0, Math.floor(random() * lines.length)))]
}
