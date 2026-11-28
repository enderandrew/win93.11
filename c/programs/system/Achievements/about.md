# Achievements

Part of Windows 93.11, an unofficial fork of [Windows 93](https://www.windows93.net) by the Windows 93 crew.

Trophies for the things you do in Windows 93.11 and its games. New ones pop up in the corner as you earn them; click the pop-up to come here.

- **Locked** achievements are greyed out. Ones that count something (7 Daily Boards, say) show how far along you are.
- **Secret** achievements stay a question mark until you find them.
- **View** shows or hides the locked ones and changes the order.
- **File → Reset Achievements** forgets the ones for the app selected on the left (or all of them).

For app makers: `import { achievements } from "/42/api/os/achievements.js"`, then `achievements.unlock("myapp.something")`. List yours in `42/api/os/achievements/catalog.js`, or call `achievements.define([...])` from your app.
