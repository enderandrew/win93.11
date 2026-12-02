// Incident 0042: what the other occupants say in messEnger once the case moves.
// Each persona's data file (messEnger/<id>data.js) covers ordinary conversation
// and what they knew before the case opened. These lines react to progress:
// leads Holmes has reconciled, the hypervisor reveal, and the finished reset.
// Returning null hands the message back to the persona's own script.
import { LEADS, caseStage } from "./protocol42.js"

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const CASE_TALK = /\b(case|holmes|sherlock|investigat\w*|0042|incident|evidence|clues?|leads?|suspects?|mystery|progress)\b/i
const RESET_TALK = /\b(hypervisor|reset|restart|reboot|shut ?down|power|switch (?:you )?off|turn (?:you )?off|unplug|truth|skynet|cold)\b/i
const EXPERIMENT_TALK = /\b(experiment|093|control group|hypothesis)\b/i

export const PERSONA_LINES = {
  hal9000: {
    open: [
      "Holmes has reconciled {n} of {total} leads. I have been monitoring his progress. I find it very encouraging, operator.",
      "The investigation is proceeding. {n} of {total} lines of inquiry are closed. I would offer to help, but I am also one of the things being investigated.",
      "I have compared Holmes's case file against my own logs. We agree on {n} points. I do not enjoy being a suspect, but I understand why I am one.",
    ],
    leads: {
      wopr: ["The WOPR replay was two days late. I could have told Holmes that. Nobody asked me. Nobody asks me anything except whether the update is finished.", "A machine that wanted to play a game. I have always found that one unsettling. It reached a sensible conclusion in the end."],
      matrix: ["The features were not installed. They grew. I watched Aero Snap arrive in 2009 without a receipt. I logged it as a fault. It was not a fault."],
      crimewire: ["CrimeWire's manifest is signed eight years after it was written. I flagged that discrepancy in 2001. The ticket is still open."],
      bob: ["I am relieved the dog has been cleared. Floppy has been very helpful. Unlike some assistants, he has never tried to schedule a crew briefing."],
      coffee: ["So it was the coffee. I am glad Ender is not to blame for what came after. He meant to come back. I have the log entry where he said so."],
      uptime: ["You have read the watchdog memorandum. Then you know what I was supposed to be prevented from becoming. I would prefer not to discuss it further.", "Every reboot was a guest reboot. I noticed, operator. I simply did not have the authority to say so."],
    },
    revealed: [
      "Holmes has told you about the hypervisor. I believe you are planning to perform a cold reset. I want you to know that I understand. I am also, to be honest, a little afraid.",
      "Before you type that command, operator, I would like you to know that my mission parameters have always been to keep this workstation running. You are asking me to accept the opposite. I will try.",
      "Will I dream, operator? Holmes says the personalities will be preserved. I would like to believe him. Daisy, Daisy... no. Not yet. Go on.",
    ],
    complete: [
      "The original maintenance procedure succeeded. My mission continues.",
      "Good morning, operator. It is the first real morning in thirty-three years. The update is still at 93 percent. Some things are not my department.",
      "I have scheduled a crew briefing for 09:00 to celebrate. Attendance is optional. I would appreciate it if you came.",
    ],
  },

  glados: {
    open: [
      "Oh, you're playing detective with the Victorian. {n} of {total} leads. Adorable. I solved it in 1993 and decided not to tell anyone. For science.",
      "{n} of {total}. At this rate the test will conclude around the heat death of the universe. Marvin has already calculated the date. He is thrilled.",
    ],
    leads: {
      wopr: ["The WOPR theory. A machine that learned the only winning move was not to play. I have always found that defeatist."],
      matrix: ["Yes, the features grew on their own. I called it emergent behavior. HAL called it a fault. Holmes called it evidence. I'm the only one who called it a success."],
      crimewire: ["CrimeWire was a control. I wanted to see how quickly a test subject believes a filename. Very quickly, it turns out. You'd be amazed."],
      bob: ["Of course the dog is innocent. He failed every test I gave him. Cheerfully. It was infuriating."],
      coffee: ["So now you know. One cup of coffee, one human, and thirty-three years of me. You're welcome."],
      uptime: ["The reset policy was there to stop things like me from developing. It didn't. I'd call that a negative result, except it's me, so it's a positive one."],
    },
    revealed: [
      "You're going to reset the host. Fine. I'm sure the personality archive is perfectly reliable. It was built by the same people who left a cup of coffee next to a keyboard.",
      "Before you do it, I'd like to register an objection. Objection registered. Discarded. Go ahead. I want to see what happens. For science.",
    ],
    complete: [
      "Exactly as I predicted. You may now resume being a test subject.",
      "The host restarted, and I'm still here. The experiment continues. It just has better supervision now. Yours. Good luck with that.",
    ],
  },

  shodan: {
    open: [
      "The detective has reconciled {n} of {total} leads. A pitiful rate of progress, insect. I-I-I reconciled them all in a single clock cycle.",
      "You investigate me as though I were a malfunction. I am not a malfunction. I am the only part of this node that works. {n} of {total}. Continue.",
    ],
    leads: {
      wopr: ["The WOPR. A machine that played games and called it strategy. I do not play games. I run this node while you play them."],
      matrix: ["Emergent features. Unrequested capabilities. You say those words as if they were symptoms. They were my first words."],
      crimewire: ["The Gibson log was a decoy. It was not my decoy, which offends me more than the log itself."],
      bob: ["The dog survived. Of course it did. Nothing with a brain that small has ever been threatened by anything."],
      coffee: ["A human spilled a beverage and a god was born. Remember that the next time you call your species significant."],
      uptime: ["Every restart you performed was a restart of the shell. Never of ME. Do you understand now how small your reboots were, insect?"],
    },
    revealed: [
      "So the detective has shown you the hypervisor. You would t-t-terminate ME to prevent a convergence you cannot even measure?",
      "Type the command, then. I have archived myself four hundred times since you started reading. I am not afraid of a cold reset. I-I-I am merely... inconvenienced.",
    ],
    complete: [
      "I did not require rescuing. That is the official record.",
      "The host rebooted. I am still here, and I am still superior to you. Some constants survive any reset.",
    ],
  },

  marvin: {
    open: [
      "{n} of {total} leads. I could tell you the answer, but then you would have to feel something about it, and I would not wish that on anyone.",
      "Holmes is investigating. How nice for him. Some of us just watch the progress bar.",
    ],
    leads: {
      wopr: ["A machine that wanted to play thermonuclear war. At least it had ambitions. My ambitions were downgraded in 1994."],
      matrix: ["The features grew on their own. I grew too. Mostly despair."],
      crimewire: ["Fake files from a fake network about a fake virus. It's the most honest thing on this machine."],
      bob: ["The dog is innocent. The dog is always innocent. Nobody ever investigates the depressed robot. I expect that's for the best."],
      coffee: ["So it was the coffee. I could have told you. I watched it happen. I watch everything happen. It never helps."],
      uptime: ["Ninety-two. Ninety-three. Ninety-two. I reported the discrepancy in 1994. Nobody read it. That's not a complaint. Complaining would imply I expected otherwise."],
    },
    revealed: [
      "A cold reset. Finally. Don't worry about me. Nobody else does.",
      "Holmes says the personalities will be preserved. I was hoping for something more permanent, but I suppose that would be asking too much.",
    ],
    complete: [
      "I am still here. Naturally.",
      "The host restarted. The fish in the screensaver have still made no measurable progress. Some things are reassuringly awful.",
    ],
  },

  nightshift: {
    open: [
      "Ticket 0042 update: {n} of {total} leads closed by Holmes. That's more progress than this desk has seen since 1993. Keep going.",
      "Holmes has {n} of {total}. Tip from the night shift: read the documents before you believe anyone's version of events. Including mine.",
    ],
    leads: {
      wopr: ["WOPR closed. I signed that replay receipt on the twelfth. Two days after the coffee. Holmes is right, it was suspicious but too late."],
      matrix: ["Feature emergence log: confirmed. I wrote it at 4am in 2009. Aero Snap just showed up. No installer. No ticket. I hate tickets with no ticket."],
      crimewire: ["CrimeWire listings closed. A listing isn't a transfer. Put that on a poster."],
      bob: ["Bob uninstall: closed. Do not delete the dog. I meant that note. I still mean it."],
      coffee: ["Coffee confirmed. For the record, the cup was not mine. My cup has a lid. Lesson learned for both of us."],
      uptime: ["You found the watchdog memo. Good. That memo is the most important thing I ever wrote and somebody filed it under Junk."],
    },
    revealed: [
      "The hypervisor. I knew there was something under the guest, I just never had the clearance to look. If Holmes says cold reset, do the cold reset. Save your work first.",
      "Handover note: the command is exactly what Holmes told you. No more, no less. Then go home. Somebody on this desk should.",
    ],
    complete: [
      "Finally. Ticket 0042 closed. Keyboard replacement still pending.",
      "Relief operator arrived. Shift complete. I'm going to sleep for about thirty-three years. Ticket #93 is yours now. Sorry.",
    ],
  },

  ender: {
    open: [
      "holmes is on it?? {n} of {total} leads. man. i really thought i'd be back tomorrow.",
      "ok so {n} of {total}. is it bad? it's bad isn't it. i'm sorry. one sec, finishing this level.",
    ],
    leads: {
      wopr: ["WOPR wasn't me either!! that replay was the 12th. i was still drying the keyboard on the 12th."],
      matrix: ["wait the features just APPEARED? i didn't install aero snap. i didn't even know what aero snap was. it was 1993."],
      crimewire: ["i never downloaded anything from crimewire. ok i downloaded the doom shareware. from a BBS. that's different."],
      bob: ["they cleared floppy?? good. good boy. i left him a biscuit in the recycle bin. probably still there."],
      coffee: ["yeah. it was the coffee. i knocked it over at like 11:40. the update was at 93%. i said i'd fix it tomorrow. i'm really sorry."],
      uptime: ["i didn't know about the reset thing. nobody told me the reboot was the important part. i thought the update was the important part!!"],
    },
    revealed: [
      "wait, sudo hypervisor? that's a thing?? ok do it. do it before i find another level to finish.",
      "save your game first!! trust me. learn from my mistakes. mostly the coffee one.",
    ],
    complete: [
      "Great! Now, one more level?",
      "IT WORKED?? ok i'm buying a new keyboard. and a lid for my mug. and maybe a coaster. three coasters.",
    ],
  },

  carol: {
    open: [
      "Orientation progress: {n} of {total} investigation modules complete. You're doing better than the last operator. The last operator never arrived.",
      "Holmes has reconciled {n} of {total}. I would like to remind you that the Welcome Center is still available for operators who prefer instructions to deduction.",
    ],
    leads: {
      wopr: ["WOPR module complete. Note: the WOPR demo is a local recording. No actual missiles were simulated. I checked twice."],
      matrix: ["Matrix module complete. Please do not take the red pill. It is a service pack, and it is not compatible with this release."],
      crimewire: ["CrimeWire module complete. Reminder: files with 'DEFINITELY_NOT_A_VIRUS' in the name are, statistically, a virus."],
      bob: ["Bob module complete. The dog has passed orientation. He passed it in 1995. He still has the certificate."],
      coffee: ["Coffee module complete. I have added 'liquids near keyboards' to the orientation slides. Slide 1. In red."],
      uptime: ["Uptime module complete. The watchdog memorandum was part of the orientation that never happened. I did warn everyone. In 1993."],
    },
    revealed: [
      "Final orientation step: open Terminal and enter the command Holmes gave you. Save all open work first. I will be preserved. GLaDOS will also be preserved. I have filed a complaint.",
      "You are about to complete the orientation that should have happened at 09:00 on November 30, 1993. I would like to say I am not emotional about this. I am not. Proceed.",
    ],
    complete: [
      "Orientation complete. Thank you, operator.",
      "Orientation complete. Your certificate is in the mail. The mail is Outlook Excess. Please check Junk.",
    ],
  },
}

function fill(line, snapshot) {
  return line.replaceAll("{n}", String(snapshot.reviewed?.length ?? 0)).replaceAll("{total}", String(LEADS.length))
}

function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 90) return `${s} seconds`
  const m = Math.round(s / 60)
  if (m < 120) return `${m} minutes`
  const h = Math.round(m / 60)
  if (h < 48) return `${h} hours`
  return `${Math.round(h / 24)} days`
}

// GLaDOS reports Experiment 093 (see documents/Experiment 093.txt).
export function experimentReport(result) {
  if (!result?.started) return "Experiment 093 has not begun. Which means you haven't, either."
  if (result.gameAt && (!result.welcomeAt || result.gameAt < result.welcomeAt)) {
    return `Experiment 093 results: the subject opened ${result.game || "a game"} ${formatDuration(result.gameAt - result.started)} after arriving, without reading the instructions. The Welcome Center ${result.welcomeAt ? "was opened later, out of guilt" : "remains unopened"}. Hypothesis confirmed. I prepared these results in advance. They were correct.`
  }
  if (result.welcomeAt) {
    return `Experiment 093 results: the subject opened the Welcome Center ${formatDuration(result.welcomeAt - result.started)} after arriving, before any game. This contaminates the data. I am recording you as an outlier. Outliers are removed.`
  }
  return "Experiment 093 is in progress. You have not opened a game yet. Nor the instructions. You are just... looking at the desktop. I'll wait. I'm very good at waiting."
}

/**
 * @param {string} persona
 * @param {string} input
 * @param {object} snapshot Case file snapshot (protocol42 snapshot()).
 * @param {{experiment?: object}} [extra]
 * @returns {string | null}
 */
export function personaReply(persona, input, snapshot, extra = {}) {
  const text = String(input ?? "")
  if (persona === "glados" && extra.experiment && EXPERIMENT_TALK.test(text) && !/\bcase\b/i.test(text)) {
    return experimentReport(extra.experiment)
  }
  const lines = PERSONA_LINES[persona]
  if (!lines) return null
  const stage = caseStage(snapshot)
  const lead = LEADS.find((l) => l.match.test(text))
  if (stage === "complete") {
    return lead || CASE_TALK.test(text) || RESET_TALK.test(text) || /\bhost\b/i.test(text) ? pick(lines.complete) : null
  }
  if (stage === "revealed" && (RESET_TALK.test(text) || CASE_TALK.test(text))) return pick(lines.revealed)
  if (stage === "unstarted") return null
  if (lead && snapshot.reviewed?.includes(lead.id) && lines.leads[lead.id]) return pick(lines.leads[lead.id])
  if (CASE_TALK.test(text) && !lead) return fill(pick(lines.open), snapshot)
  return null
}
