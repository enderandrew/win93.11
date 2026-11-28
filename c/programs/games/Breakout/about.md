# Breakout

## Story Mode
`You read that right. The game now features a story that unfolds over 90 levels with multiple endings.

## Powerups
`Powers randomly drop upon destroying blocks`

* Big Paddle
    * Makes your paddle 2x longer
* Small Paddle
    * Shrinks your paddle in half
* Extra Life
    * `You probably guessed it.` Gives an extra life
* Fireball
    * Turns the ball into molten lava, melting every brick in its path
* Big Ball
    * Makes your ball 2x bigger
* Small Ball
    * Shrinks your ball in half
* Fast Ball
    * Your ball moves faster
* Slow Ball
    * Your ball moves slower
* Multiball
    * Multiplies your ball into 3 smaller balls
* Sticky Paddle 
    * Catches the ball on each paddle hit. Works with multiball. You can catch and launch multiple balls.
* Confused 
    * Look, I am easily confused. Directions temporarily reversed
* Chaos 
    * The ball has a mind of its own.
* Lasers
    * They aren't on sharks sadly.
* Split Paddle
    * Two paddles with a gap in between.
* Exploding Balls
    * The ball can explode up to 8 bricks around any brick it hits.
* Floor
    * A temporary floor appears preventing you from losing all balls / lives. (works with multiball!)
* Frozen Paddle
    * Your paddle is covered in ice and can't move for five seconds.
* Lights Out
    * Who is afraid of the dark?
* Ghost Paddle
    * If the paddle is idle, it becomes a ghost paddle that can't hit balls or pick-ups
* Magnet
    * Power-ups: Gotta Catch Em' All!
* Reset
    * Reset all active effcts
* Time-Extend
    * Add 7 seconds to all active effects
* Orbitals
	* Two small orbs circle the ball at a fixed radius. They can break bricks but also collide with bumpers/lasers (fun chain reactions).
* Lightning
	* Ball is electrically charged. When it hits a brick, a lightning bolt zaps out to both sides, damaging bricks.
* X-Factor
	* Destroys bricks in an X shape
* Power-Smash
	* Press space to jump / lunge with the paddle when you have this power-up. A well timed lunge will blast multiple bricks in a shotgun blast effect.
* Tractor Beam
	* Pulls balls towards center of bricks.
* Flip Gravity
	* Ball doesn't fall down as much
* Transmute
	* Turns hard/armored bricks soft
* Curveball
	* Bend it like Beckham!
* Sonic Boom
	* On demand, high-yield detonation wave. Press space to fire it.
* Ghost ball
	* Translucent ball that is hard to seems
* Crosswind
	* Sudden gusts of wind
* Decoy Balls
	* 3 Phantom clone balls
* Shrinking Paddle
	* Shrinks with every hit
* Drunk Ball
	* Hiccups and stumbles every 1.5 seconds

## Gameplay
* Power-ups are now falling objects you have to catch. Risk/reward aspect of gameplay.
* Mouse, keyboard and touch controls. I haven't tested it on a tablet yet.
* 5 THEMED BOSS BATTLES!
* GAMEPAD SUPPORT!
* Double-tap left or right to dash quickly to the side
* Dynamic court where walls can pop up and vents can open in the ceiling
* Put spin/english on the ball by moving the paddle as you hit it.
* End-game challenges when you get to the last 5 bricks in a level.
	* Shuffle mode. When there are 5 bricks left, the remainging bricks will run and hide. This is always in play with the last 5, in addition to one of the random modes below.
	* Bumpers. Sonic the Hedgehog was kind enough to lend us his spinball bumpers.
	* Laser Grid. Lasers turn on and off, which deflect the ball.
	* Sudden Death. Bricks keep lowering a row. Destroy them before they hit the bottom and you die!
	* Mirror World. The ball can teleport / mirror over to the other side.
	* Ghost Bricks. Bricks can't be broken when as they move in and out of ghost mode.
	* Spikes. Three spikes travel along the left/right walls and ceiling (sine eased). If the ball hits a spike, you lose a ball.
	* Ricochet. Wild bounces off objects - updated to be more random angles and different from Bumpers
	* Rotate. Don't get dizzy.
	* Fight Back. The remaining bricks fight back and shoot lasers at you.
	* Virus. Infected green bricks and can spawn new virus blocks
	* Last Stand. Reinforces remaining bricks with armor
	* Doppleganger. Enemy paddle is actively working against you
	* Virus. Infected green bricks and can spawn new virus blocks
	* Overdrive. Speed increases by 5% every 8 seconds
	* Shockwave. A shockwave ring emerges from the center every 5 seconds
	* Eclipse. Can you play in the dark?
	* Mitosis. Broken bricks divine into twin, half-sized blocks.
* 5 difficulty levels
* The ball launches from a different spot and angle depending on the position of the paddle
* Portals. Don't tell Aperture Labs. I don't need Cave Johnson and GladOS coming after me.
* Black hole. Gravity well affects the ball. The effect is based on the current size of the ball.
* Study bricks have 2 or 3 hit points. Balls do different damage based on size and speed.
* Fireballs do 2 damage and lasers do 1.5 damage
* Combos! Get bonus points for racking up combos.
* Record local and global high scores stored online in a basic sqlite DB.
* Removed levels that were references to Hacker Forums and generated tons of new levels. Nothing against Hacker Forums, but I'm not a member and it seems weird to use their levels.
* Added new levels with my limited pixel art ability. Over 70 levels now!

## Combo Effects
* Demolition (Explosive vs. Bumpers): An Exploding Ball doesn't bounce off a Bumper; it detonates it, destroying the bumper and damaging any nearby bricks.
* Weed Whacking (Lasers/Explosives vs. Spikes): Spikes normally kill the ball. However, Lasers should cut them down, and Exploding Balls should blow them up, creating safe zones.
* Thermal Thaw (Fireball vs. Frozen): If your paddle is Frozen by the "Virus" or "Ice" effect, picking up a Fireball power-up should instantly melt the ice and free you.
* Magnetic Stabilizer (Magnet vs. Chaos): If "Chaos Mode" is making the ball wobble unpredictably, catching it with the Magnet/Sticky paddle should "stabilize" it, ending the Chaos effect immediately.

## Meta
This project wouldn't be possible without the following people:

[Gel Studios](https://github.com/gelstudios): [Gitfiti Project](https://github.com/gelstudios/gitfiti)

[Jake Gordon](https://github.com/jakesgordon): [Breakout Project](https://github.com/jakesgordon/javascript-breakout)

The HF community for submitting levels, bug reports, and general game suggestions.
