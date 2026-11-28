/*
  Half-Life 3 "CONFIRMED" joke loading screen.
  
  20,837,036 permutations

  Loaded from index.html as a plain <script> (no Windows 93.11 dialog API needed), so the
  whole thing lives in one page and never navigates away from the desktop.

  Shows the splash with random loading messages for LOADING_SECONDS, then fades out and
  starts the Portal "Still Alive" end credits (cake.js).

  Testing helpers:
    index.html?wait=5   shortens the wait to 5 seconds
    Konami code         (up up down down left right left right B A) plays the Konami sound
                        (/c/users/windows93/interface/sounds/KONAMI.ogg) and skips straight to the song
*/
;(() => {
  const LOADING_SECONDS = 120

  const params = new URLSearchParams(location.search)
  const waitSeconds = params.has("wait")
    ? Math.max(0, Number(params.get("wait")) || 0)
    : LOADING_SECONDS

  const randomItem = (list) => list[Math.floor(Math.random() * list.length)]

  const verbs = `\
Abandoning
Accessing
Allocating
Apologizing to shareholders
Artificial-intelligencing
Autosaving
Awaiting GabeN's blessing
Backlog-padding
Benchmarking
Beta-testing
Blaming hitreg
Bootlegging
Botting
Boycotting
Browsing
Buffing
Building
Calculating
Cancelling
Case-opening
Cash-grabbing
Checking
Cloud-saving
Cloud-syncing
Compiling
Compiling shaders for
Computing
Configuring
Confirming
Connecting
Consuming copium
Containerizing
Copyright-striking
Counting to three
Crating
Crouch-jumping
Cross-promoting
Crowbar-tuning
Data-mining
Day-one patching
Debugging
Decompiling
Decompressing
Delaying
Delaying for Valve Time
Deleting
Deprecating
Desyncing
Discounting (-90%)
Dockerizing
Doomscrolling
Downloading
Early-accessing
Emulating
Escalating to Steam Support
Executing
Exploring
Fine-tuning
Firing email to Gabe
Flashing custom BIOS
Forking
Formating
Forwarding
Frame-generating
Garbage-collecting
Gaslighting
Generating
Git-pushing to production
GPU-Scalping
Grass-touching
Greenlighting
Hallucinating
Hoarding trading cards
Hotfixing
Impersonating
Initializing
Inserting
Iterating
Jailbreaking
Jitter-buffering
Leaking on Discord
Leaking on War Thunder forums
Liquid-cooling
Live Streaming
Loading
Localizing
Locking-down
Logging
Lootboxing
Manipulating
Mass-reporting
Matriculating
Memory-leaking
Messing
Micro-benchmarking
Micro-transacting
Min-maxing
Mining crypto on
Modeling
Monetizing
Mounting
Nerfing
Noclip-glitching
No-scoping
Open-sourcing
Overclocking
Over-engineering
Overfitting
Over-hyping
Pasting
Path-tracing
Paywalling
Perfecting
Performing
Porting to mobile
Porting to Source 3
Pre-ordering
Pre-vizzing
Probing
Processing
Procrastinating
Promoting
Prompting
Quantizing
Ragequitting
Rage-uninstalling
Ratioing
Ray-tracing
Rebalancing
Rebooting
Rebuilding navigation mesh
Recompiling
Refactoring
Refunding
Refusing to count to three
Rendering
Reticulating
Review-bombing
Ripping off
Rolling back
Rooting
Rubber-banding
Sandboxing
Save-scumming
Scanning
Scraping
Searching
Securing
Selecting
Shadow-banning
Side-eyeing
Simulating
Skin-gambling
Speedrunning
Stream-sniping
Strategizing
Sub-ticking
Sunsetting
Surfing
Synchronizing
Teabagging
Teasing
Thermal-throttling
Tokenizing
Transforming
Translating
Unboxing
Uncapping framerate of
Under-volting
Unoptimizing
Unzipping
Updating
Upscaling
Vectorizing
Wall-hacking
Wheeling desk around
Wishlisting
Writing
`
    .split("\n")
    .filter(Boolean)

  const preNames = `\
0.1% low
3D
3dfx
8GB
12VHPWR-melting
16-core
24 FPS cinematic
60 FPS locked
144Hz
240Hz
$70 standard
AI-generated
Adobe
almost official
alpha
Alyx-approved
AMD
anti-cheat
anti-consumer
Aperture Science
Aperture-patented
Artifact-tier
asset-flipped
auto-aimed
auto-generated
backlog-rotting
banned-in-Australia
Battle-Scarred
battle-pass
beta
Black Mesa
bloatware-packed
Borealis-bound
brainrot-infested
broken-on-launch
c++
CERN
ChatGPT
cloud-native
coil-whining
Combine-approved
copium-fueled
crowbar-grade
crypto-backed
cyberpunk
daily-login
data
day-one
decompiled
Denuvo Anti-Tamper
Denuvo-encumbered
Denuvo-riddled
Discord-moderated
DLSS 3.5 Frame-Gen
DLSS-upscaled
Doom-running-on
dormant
dormant-franchise
down-voted
Early Access
emoji
encrypted
epic
Epic-exclusive
episodic
esports-calibrated
esports-ready
extreme
facial
Factory New
fan-fic
fan-translated
faster
field-tested
flat-hierarchy
flip-knife-themed
FOMO-driven
forked
FOV-constrained
frame-generated
frame-pacing-ruined
freeBSD
freeware
furry
Gabe Newell's
Gaben-certified
game developer's
gamer-chair
gaming
gaming edition
Geforce
Gentoo
GLaDOS
G-Man-contracted
GMod-compatible
GNU
GoldSrc
Google
Gorgon Freeman's
grass-touching
Greenlight-era
G-Sync-compatible
GTX
hacked
handled
hard-coded
hardware
hat-based
heavily-modded
hentai
high dynamic range
high-end
high-refresh
hitscan
idle
idle-clicker
incremental
influencer-recommended
inversed
itch.io-indie
jailbroken
John Carmack's
kernel-level
key-reselling
keyframed
killstreak
kitten
lag-compensated
lag-free
large-language
last
late-stage-capitalist
leaked
leak-confirmed
Like-a-Boss
liquid-cooled
localization-focused
lol
low-cost
low-latency
low-poly
major
MEGA
meme
meme-tier
memory
micro-stuttering
mid-tier
Minimal Wear
minor
missing-texture
MOAR
mod-broken
modded
modular
Mozilla
nano
native-4K
neon-lit
neural
never-releasing
new
next level
Nintendo
no-clip
non-linear
nostalgia-bait
NSFW
NVIDIA
open-weights
OpenGL
over9000
over-budget
overclocked
overmonetized
overpriced
parasocial
Pascal-powered
patch-dependent
path-traced
pay-to-progress
pay-to-win
peer-to-peer
perfect-match
pessimized
physics-enabled
pirated
pixel-art
pizza-flavored
polygon
porn
post-apocalyptic
post-modern
pre-computed
pre-order exclusive
pre-post-apocalyptic
PRO
programmed-in-COBOL
programmed-in-RUST
prompt-engineered
proprietary
Pro SSG
purple-and-black-checkerboard
Quantum
QuickTime
R4
Radeon
ragdoll-enabled
random
ray-marched
ray-traced
Reddit-approved
region-locked
reverse-engineered
review-manipulated
RGB-illuminated
RGB-synced
Ricochet-tier
roguelike
rooted
RTX
salty
scalable
scene
script
SDL
server-side
shader
shader-cached
shareware
shovelware
Sid Meier's
signifiant
single-threaded
skeletal
skill-issue
Skibidi-inspired
slowed
software-rendered
Souls-like
Source 1
Source 2
Source 3
Source Filmmaker
spaghetti-coded
spammed
sponsored-by-Raid-Shadow-Legends
StatTrak™
static
Steam
Steam Deck-verified
SteamDB
SteamOS
steam-powered
stutter-heavy
sub-tick
sudo
Summer Sale
super
sweat-stained
system
teh
thermal-throttled
thermal-throttling
third-party
time-gated
TITAN X
touch-grass
toxic
toxic-casual
tradable
trade-banned
Tri-X
trojan
troll
ultimate
ultra HD
uncalibrated
uncompressed
unoptimized
unpatched
Unreal Engine
unreleased
unsecured
unstable
updated
user
user-generated
VAC-banned
VAC-secure
Valve
Valve-certified
Valve-Time
vaporware
vertical-sync
virtual
volumetric-fog
Voodoo 3D
voxel-based
VR
VR-motion-sickness-inducing
VRAM-starved
V-Synced
Vulkan
washed-out
web3
weeb
well-worn
Winter Sale
wizard
workshop
zero-day
zero-latency
`
    .split("\n")
    .filter(Boolean)

  const names = `\
0.1% low framerate dip
10-minute YouTube sponsor segment
12VHPWR cable
16-pin power connector fire
30 FPS target
3D printer
40-page EULA
500-game backlog
address-space
AI Slop
Airboat sequence
algorithm
Alyx Vance body pillow
ambient occlusion artifact
anti-aliasing
anti-cheat bluescreen (BSOD)
Aperture Science facility
Aperture Science Weighted Storage Cube
API
Artifact 2.0 cancellation blog post
Artifact card pack
asset-flip
asymmetrical mouse grip
backlog guilt
battle pass tier skip
Black Mesa Research Facility
Blackberry
blue light filter glasses
Borealis coordinates
bot-match
brainrot compilation
branch
build
cake that is a lie
cat gif
CD-ROM
chat moderation bot
chat-ban
cheat code
Cheeto dust on WASD
Claw grip carpal tunnel
client-server-architecture
cloud save conflict
coil whine resonance
Combine Overwatch voice filter
Community Market fee (15%)
computer
connectors
cookie
copium overdose
core-dump
corgi-butt
counter-strike case
crouch-jump keybind
crowbar hit sound
crowbar skin
crunch-time pizza box pyramid
crypto-bullshit
CS knife skin
custom skin gambling ring
Daily Login Reward
database
datacenter
Day-0 hotfix patch notes
Day 1 Patch
Dead Pixel on brand-new OLED
Deadlock playtest invite
Denuvo Anti-Tamper
Denuvo performance hit
desk-on-wheels
desktop
development kit
Discord leak
Discord mod application
DLSS ghosting trail
document
dog
dogecoin
DRM-bullshit
DualSense stick drift
dust2 B-site rush
Early Access roadmap promise
electricity bill
email
energy drink spill
engine
Epic Games launcher stutter
episode
Episode 2 cliffhanger
Episode 3 script
ergonomic gaming chair
escapism
esports tournament
Ethernet cable
fan-made UE5 remake
fiber optic ping spike
file
file allocation table
filesystem
firewall
Flash Sale
flat hierarchy desk wheel
foam finger
folder
format
FOV slider
frame buffer
frame pacing spike
framerate
FTP server			   
Gabe Newell
Gabe Newell email reply ("Yep")
Gabe Newell's knife collection
Gabe Newell's yacht
gameplay trailer
Gamer Fuel
gaming rig
Garfield Kart reboot
Gargantua stomp
generator
Gibson
giant red ERROR model
GLaDOS
glass-mousepad
G-Man monologue
G-Man suitcase contents
Gordon Freeman's glasses
Gordon Freeman's ponytail
GPS coordinate
GPU prices
GPU sag bracket
GPU scalper
GPU undervolt profile
graphic card
Gravity Gun
guild chat
hacker
hacker-known-as-4chan
hair physics
Half Life 3 design document
Half Life 3 fan-fic
Half-Life 3 trademark filing
hard disk
hardware
hardware survey
hash_function
Hat Simulator
headcrab latch
headcrab plushie
headset
HEV suit voice ("Major fracture detected")
hitbox desynchronization
home directory
horse armor DLC
hot mic chewing noises
HTML5 canvas
infinite loading screen
iPhone
Java update
kernel exploit
kernel-level anticheat rootkit
keycap
Kick stream contract
kill-cam replay
knife unboxing video
Lamarr the de-beaked headcrab
laptop
launch day DDoS attack
LED light strip adhesive failure
Left 4 Dead 3
level transition loading pause
Linux distro
linux support
liquid metal leak
live cd
localization files
loot box
looter-shooter
Macintosh
malware
manager
md5 hash
meat-hook ragdoll
media
megabyte
Metacritic user review bombing
micro-stutter in cutscenes
microtransaction store
milf
Minecraft mod
moar ram
mod
model
module
monetization strategy
monitor
motion sickness bag
mouse bungee
motherboard
mountain of unplayed indie games
multi-monitor color mismatch
NDA violation lawsuit
netcode tickrate
network
neural network
NPC pathfinding collision
nude model
NFT-scam
NVMe drive heatsink
OLED burn-in ghost of HUD
one-guy indie dev burnout
online friend
OnlyFans
only-partially broken prototype
Orange Box
overclock
overclocking crash log
pagefault
Panda Expansion
particle effect
patch notes
path-traced puddle reflection
PDF
Perl script
physgun
physics engine prop explosion
Pick up that can cop
piece of shovelware crap
pile of Steam Trading Cards
ping compensation prediction
pizza
pizza.dll
plug-in
pokemon knock-off
pop up
porn mod
Portal Gun
potato
pre-order bonus DLC
pre-rendered cutscene stutter
pro gamer thumb callous
procrastination
program
proprietary display cable
purple and black checkerboard texture
python script
Quake engine
quarantined-attachment
rage-uninstallation
ragdoll glitch
raid boss
rainbow LED keyboard
RAM downloader
random access memory
Ravenholm zombie scream
reaction video
read only memory
reality avoider
Recycle Bin
Reddit megathread
regional prices
release
remaster
review bomb
Rick-Roll
Ricochet 2 remake
rollback code
room-scale VR collision with wall
RPG mechanic
RTX 5090 fire hazard
RTX ray-reconstruction blur
salt in post-game lobby
save file corruption
scam
scammer
scan
screen-space reflection artifact
script
SDK
search engine
server tickrate downgrade
Service Pack 1
Service Pack 2
Service Pack 3
setup
shader compilation stutter
shadow-drop reveal trailer
sketchy friend request
skill-issue
Skyrim re-re-release
Sonic fan-game
Source 3 engine
Source Engine air-strafing
Source spaghetti code
spam
spammer
spawn-camper
splines
software
source code
spreadsheet simulator
Stattrak™ music kit
Steam Awards badge
Steam Cloud
Steam Cloud sync error
Steam Controller touchpad
Steam Deck OLED battery
Steam gift card receipt
Steam Greenlight zombie asset flip
Steam Level 1000 profile
Steam Library
Steam Point Shop animated anime border
Steam refund policy loophole
Steam review with 3,000 hours saying "it's ok"
Steam Support ticket
Steam Workshop mod
Stepbrother videos
streamer rage-quit clip
stylesheet
sub-tick network packet
super computer
super user
suspicious link
system crash dump
system32.dll (are you sure?)
tactical reload animation
Team Fortress 2 Heavy update
Team Fortress 2 sniper bot
Team Fortress hat
teammate disconnect penalty
teh internet
TF2 coconut.png
thermal paste application
thermal throttling alert
third-party-launcher
TikTok attention span
token limits
tool
touch-grass protocol
toxic lobby
trade request
trademark renewal leak
trojan
twitch streamer apology
unannounced VR project
Unreal Engine 5 tech demo
unskippable intro logo with the valve in the guy's head
unverified leak on Reddit
update
user
VAC authentication error
VAC ban notification
VAC netcode
Valve Index finger tracker
Valve Time conversion table
Valve Time schedule
version
vibrating controller
virtual community
virus
Visual Novel
Vortigaunt chant
VRAM allocation spillover
VR-chat
vulnerability
Waifu Girlfriend
WASD finger cramp
window
Winter Sale
Workshop item
Yaoi
YouTube 4-hour video essay
Youtuber
zero-gravity physics glitch
`
    .split("\n")
    .filter(Boolean)

  const screen = document.getElementById("hl3")
  const stillAlive = document.getElementById("stillalive")

  screen.innerHTML = `
    <div class="hl3-box">
      <img src="splash.jpg" alt="" draggable="false">
      <div class="hl3-text">
        <div class="hl3-title">Half-Life<sup>3</sup></div>
        <div class="hl3-confirmed">CONFIRMED</div>
        <div class="hl3-loading">\u200B</div>
        <div class="hl3-wait">Please wait</div>
      </div>
    </div>`

  const textEl = screen.querySelector(".hl3-loading")
  let finished = false
  let tickTimer

  function nextMessage() {
    if (finished) return
    const words = [randomItem(verbs)]
    if (Math.random() > 0.5) words.push(randomItem(preNames))
    words.push(randomItem(preNames), randomItem(names) + "...")
    textEl.textContent = words.join(" ")
    tickTimer = setTimeout(nextMessage, Math.random() * 2000)
  }

  function finish() {
    if (finished) return
    finished = true
    clearTimeout(tickTimer)
    clearTimeout(loadingTimer)
    removeEventListener("keydown", onKey)

    screen.classList.add("hl3-fade")
    setTimeout(() => {
      screen.remove()
      stillAlive.hidden = false
      cake.init()
    }, 1500)
  }

  // Konami code skips the wait
  const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]
  let konamiPos = 0
  function onKey(e) {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    konamiPos = key === konami[konamiPos] ? konamiPos + 1 : key === konami[0] ? 1 : 0
    if (konamiPos === konami.length) {
      playKonamiSound()
      finish()
    }
  }
  function playKonamiSound() {
    try {
      const sound = new Audio("/c/users/windows93/interface/sounds/KONAMI.ogg")
      sound.play()?.catch(() => {}) // (no sound if the browser blocks it; the skip still happens)
    } catch {}
  }
  addEventListener("keydown", onKey)

  cake.preloadMusic() // start downloading the song while the joke runs
  nextMessage()
  const loadingTimer = setTimeout(finish, waitSeconds * 1000)
})()
