# Terminal commands

Each folder is one command. `_lib/cli.js` is shared code (opening a Terminal when started from the desktop, `--help`, missing-argument messages, colors). It has no manifest, so it doesn't show up as a command.

Options go at the end (`grep cat notes.txt -i`), because of how Windows 93.11 reads command lines.

| Command | MS-DOS name | What it does |
|---|---|---|
| cat | type | print files (`-n` numbers lines) |
| head / tail | | first / last lines (`-n 5`) |
| wc | | count lines, words, characters |
| tree | | folder tree (`-L 2` depth, `-d` folders only) |
| du | | folder sizes (`-h`, `-s`) |
| find | | find by name (`find . -name *.txt`, `-type f/d`) |
| grep | findstr | search inside files (`-i -n -v -c -r`) |
| diff | fc | compare two files |
| dir | | MS-DOS folder listing (`dir *.txt`) |
| rmdir | rd | remove empty folders |
| column | | print a CSV file as a table |
| cp, mv, rm, mkdir | copy; move, ren, rename; del, erase; md | (existing commands, now with DOS names) |
| cls, ver, echo, date, time, cal, whoami, uptime | | the usual (`uptime` shows the guest and the host) |
| last, who, dmesg | | login and reboot history, who is logged on, kernel messages (`last reboot` is the interesting one) |
| figlet | banner | big letters |
| sl | | you meant `ls` |
| yes | | stops after 93 lines |
| wall | | posts a message to the open Trollbox |
| ping | | pings the dolphin |
| sudo | | not in the sudoers file (try `sudo make me a sandwich`) |
| edit | | opens WordPad 93 |
| scandisk | | finds bad sectors (they're always .gif files) |
| format, deltree | | HAL 9000 won't let you (`rm / -r` too) |

`fortune` lives in the Fortune app: from the Terminal it prints text (`-s` for just the fortune, `--window` for the cookie).
