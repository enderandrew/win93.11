/* PowerPointless 93's comedy department */

export const pick = (list) => list[Math.floor(Math.random() * list.length)]
export const shuffle = (list) => [...list].sort(() => Math.random() - 0.5)

export const BUZZ_BULLETS = [
  "Leverage synergies across verticals", "Circle back on action items", "Move the needle", "Boil the ocean (carefully)",
  "Drink from the firehose", "Take this offline", "Low-hanging fruit: pick it", "Align on alignment",
  "Shift the paradigm (again)", "Unpack the learnings", "Socialize the deck", "Double-click on that",
  "Peel back the onion", "Open the kimono (metaphorically)", "Run it up the flagpole", "Touch base re: touching base",
  "Deep-dive into the shallow end", "Operationalize the strategy", "Ideate the ideation", "Right-size the right-sizing",
  "Empower stakeholders to stake", "Be more agile (but slower)", "Think outside the box (box not provided)",
  "Ping the team", "Proactively react", "Monetize eyeballs", "Get all our ducks in a row", "Win-win-win",
]

export const BINGO_WORDS = [
  "synergy", "leverage", "paradigm", "circle back", "bandwidth", "deep dive", "low-hanging fruit", "move the needle",
  "action item", "touch base", "agile", "ecosystem", "pivot", "stakeholder", "deliverable", "roadmap", "scalable",
  "best practice", "core competency", "value add", "game changer", "disrupt", "holistic", "robust", "streamline",
  "align", "learnings", "quick win", "next steps", "takeaway", "offline", "drill down", "empower", "optimize",
  "mission critical", "going forward", "win-win", "innovate", "strategy", "agenda", "questions", "quarter", "review",
]

export const FILLER_SLIDES = [
  ["Agenda", ["Introduction", "Agenda", "Main content (see Agenda)", "Questions?"]],
  ["Agenda (continued)", ["Review of the agenda", "Agenda for the next meeting", "Lunch (tentative)"]],
  ["Background", ["Some things happened", "Then other things happened", "Which brings us to now"]],
  ["Executive Summary", ["Things are good", "Things could be better", "We need more slides"]],
  ["Executive Summary (Detailed)", ["See previous slide", "But longer", "With more bullets", "Like this one", "And this one"]],
  ["Our Mission", ["To have a mission", "To state it on slides"]],
  ["SWOT Analysis", ["Strengths: slides", "Weaknesses: also slides", "Opportunities: more slides", "Threats: someone reads the slides"]],
  ["Key Takeaways", ["Take these away", "Please"]],
  ["Next Steps", ["Schedule follow-up meeting", "Make more slides for it"]],
  ["Next Steps for the Next Steps", ["Step 1: Steps", "Step 2: See Step 1"]],
  ["Appendix A", ["Data we didn't show you", "For good reason"]],
  ["Appendix B", ["Even more data", "Same reason"]],
  ["Appendix C", ["This slide intentionally left mostly blank"]],
  ["Questions?", ["(Please, no questions)"]],
  ["Thank You", ["Thank you for your time", "You will not get it back"]],
  ["Thank You (Really)", ["We mean it", "Lunch is in the next room"]],
]

export const TEMPLATES = [
  ["None (Original)", null],
  ["Dad's Blue Gradient", { bg: { gradient: "linear-gradient(180deg, #000080, #1084d0)", color: "000080" }, title: "FFFF00", body: "FFFFFF" }],
  ["Corporate Teal (1997)", { bg: { gradient: "linear-gradient(135deg, #004040, #008080 60%, #40a0a0)", color: "008080" }, title: "FFFFFF", body: "E0FFFF" }],
  ["Hot Dog Stand", { bg: "FF0000", title: "FFFF00", body: "FFFF00" }],
  ["Outer Space (Stars)", { bg: { gradient: "radial-gradient(circle at 30% 20%, #fff 0 1px, transparent 2px), radial-gradient(circle at 70% 60%, #fff 0 1px, transparent 2px), radial-gradient(circle at 50% 85%, #ff0 0 1px, transparent 2px), linear-gradient(#000014, #200040)", color: "000014" }, title: "00FFFF", body: "FFFFFF" }],
  ["Parchment Scroll", { bg: { gradient: "linear-gradient(90deg, #c9a66b, #f3e3b5 10%, #f8ecc8 50%, #f3e3b5 90%, #c9a66b)", color: "F3E3B5" }, title: "5B3A1A", body: "3B2A1A" }],
  ["Matrix Screensaver", { bg: { gradient: "repeating-linear-gradient(90deg, #001800 0 18px, #002800 18px 20px)", color: "001800" }, title: "00FF00", body: "33FF33" }],
]

export const TRANSITIONS = [
  ["None", "none"],
  ["Fade", "fade"],
  ["Wipe Right", "wipe"],
  ["Dissolve", "dissolve"],
  ["Star Wipe (Professional)", "star"],
  ["Spin 720° (Executive)", "spin"],
  ["Bounce", "bounce"],
  ["Newspaper", "newspaper"],
  ["Random (All of Them, Always)", "random"],
]

export const PROJECTA_TIPS = [
  "Tip: The ideal number of bullet points per slide is 7. Plus or minus 7.",
  "Tip: If nobody asks a question, the presentation went perfectly. Or everyone left.",
  "Tip: Star Wipe is the most professional transition. Use it between every slide.",
  "Tip: Reading your slides word for word shows the audience you can read.",
  "Tip: A presentation with 80 slides is twice as good as one with 40.",
  "Tip: I'm an overhead projector. My bulb is the only bright idea in this room.",
  "Tip: When in doubt, add a chart that goes up and to the right.",
  "Tip: The laser pointer works better if you circle every word nervously.",
]

export const PROJECTA_REACTIONS = [
  [(s) => s.bullets > 6, (s) => `It looks like this slide has ${s.bullets} bullet points.\n\nStudies show audiences remember 0 of them. Would you like to add ${s.bullets} more?`],
  [(s) => s.words > 90, (s) => `This slide has ${s.words} words.\n\nWould you like me to read it to the audience, word for word, slowly?`],
  [(s) => /agenda/i.test(s.text), () => "It looks like you have an agenda.\n\nWould you like an agenda for the agenda?"],
  [(s) => /question/i.test(s.text), () => "It looks like you're asking for questions.\n\nNobody will ask any. Everyone wants lunch."],
  [(s) => /thank/i.test(s.text), () => "Thank YOU. No, thank you. No, YOU. (This could go on.)"],
  [(s) => /synergy|leverage|paradigm/i.test(s.text), () => "BINGO! Somebody in the audience just won Buzzword Bingo."],
  [(s) => s.words === 0, () => "This slide is blank.\n\nBold choice. Very minimalist. Very 'we ran out of time.'"],
]

export const LENGTH_JOKES = [
  (n, m) => `${n} slides × 2 minutes = ${n * 2} minutes.\n\nPlus "just one more thing": ${m} minutes over.\nPlus technical difficulties: ${Math.round(m / 2)} more.\nPlus finding the HDMI adapter: 10 minutes.\n\nEstimated finish: after lunch.`,
  (n, m) => `Presentation length: ${n * 2} minutes.\n\nPerceived length: ${n * 7} minutes.\n\nLength if the VP asks a question on slide 2: forever.`,
]
