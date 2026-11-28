// Clippy's unsolicited advice, by situation. {wad}, {game}, {map}, {health}, {kills}
// are filled in. Each tip can offer one button that does something useful.

export const TIPS = {
  start: [
    "It looks like you're trying to kill demons. Would you like help?",
    "Welcome to {map}! Tip: the demons are the ones shooting at you.",
    "I see you've opened {wad}. Would you like me to format it as a letter?",
    "Did you know? Pressing Esc opens the menu. Pressing Alt+F4 opens a new career.",
    "Remember to save often. I won't remind you again. (I will.)",
  ],
  lowhealth: [
    "It looks like you're dying. Would you like help with that?",
    "Your health is {health}%. Have you tried turning it off and on again?",
    "Tip: health is the red number. It is getting smaller. That's bad.",
    "I noticed you're bleeding. Would you like me to create a To-Do list?",
  ],
  death: [
    "It looks like you died. Would you like to write a eulogy?",
    "Oops! Your marine has performed an illegal operation and will be shut down.",
    "Tip: try not doing that next time.",
    "Don't worry, everyone dies. Usually less often though.",
  ],
  secret: [
    "You found a secret! I found it first, but I didn't want to say anything.",
    "A secret area! Would you like me to tell everyone?",
  ],
  level: [
    "Level complete! Would you like me to print a certificate?",
    "Great job! I've automatically uploaded your stats to nobody.",
  ],
  cheat: [
    "Cheating? I won't tell. I'll just mention it in every tip from now on.",
    "I see you've discovered cheats. I've added this to your permanent record.",
  ],
  konami: [
    "Up, up, down, down... wrong game, but okay. You're invincible now.",
    "The Konami code! You now have 30 lives. {game} doesn't have lives. You're welcome.",
  ],
  idle: [
    "Are you still there? The demons are getting bored.",
    "It looks like you're taking a break. Would you like me to play some MIDI?",
    "Tip: Doom is more fun when you press the keys.",
  ],
  massacre: [
    "{kills} kills! Would you like me to schedule a sensitivity training?",
    "Wow, that's a lot of demons. Have you considered a career in pest control?",
  ],
}

export const pick = (list) => list[Math.floor(Math.random() * list.length)]
export const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ""))
