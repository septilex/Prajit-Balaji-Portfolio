# The Dino game

A small arcade game behind the hero section. It plays itself; a visitor can take
over the jumping at any time.

## Controls

| Where | Jump | Everything else |
| --- | --- | --- |
| Desktop | Space, and again in mid-air for a double jump | Running, aiming and firing are automatic |
| Phones and tablets | Tap the scene, or Space; twice for a double jump | Running, aiming and firing are automatic |

The first jump switches off the autopilot and starts a run of the visitor's own.
The autopilot returns after 8 seconds without a jump. Only a visitor's runs can
become the best score, which is kept in `localStorage` as `dinoBestScore`.

Space belongs to the game while the ground is in the lower half of the window.
Further down the page it scrolls as usual, and fields, buttons, menus and dialogs
always keep it. Holding the key is one jump.
The second jump is available once per jump, except after a spring; the autopilot
never needs it, and neither does a visitor. A press up to 0.15 s before landing
or 0.1 s after stepping off an edge still counts. With reduced motion the scene is
one still picture and Space is left alone.

## Files

| File | Job |
| --- | --- |
| `components/DinoRunner.tsx` | Connects page and game: canvas, input, loop, shake |
| `components/dino/catalog.ts` | Every object: health, speed, hit boxes, when it appears |
| `components/dino/world.ts` | Movement, combat, collisions, fairness, difficulty. No drawing |
| `components/dino/painter.ts` | Drawing |
| `components/dino/atlas.ts` | Frame positions in `world.webp` |
| `components/dino/frames.ts` | Generated: the player's frames, shoulders, gait |
| `components/dino/pets.ts` | Generated: the pets' frames and widths |
| `components/dino/rig.ts` | How the arms hold each weapon |
| `components/dino/hero.ts` | Prepares the player's frames and arms, once per screen size |
| `components/dinoSprites.ts` | The three weapons, light and lettering |
| `public/sprites/runner/world.webp` | All 46 objects, 47 KB |
| `public/sprites/runner/hero-1..10.webp` | The ten playable dinos, 29 frames each, about 200 KB. A visit loads one |
| `public/sprites/runner/buddy-1..6.webp` | The six pets, 13 frames each, 8–13 KB. A visit loads one |
| `docs/dino-sprites/player/` | The same frames on labelled sheets, and the script that draws them |
| `docs/dino-sprites/*.png` | The same objects as individual transparent sprites (frames side by side) |
| `tests/dino-world.test.mjs` | Plays the simulation without a browser |

## Artwork

- The sprites were cut one by one from the supplied Game Asset Reference Sheet,
  cleaned, and brought to one pixel density. Stride and wing frames were made
  from those pictures. Creatures face left.
- One sprite cell is half an art pixel (`PX / 2`), so about 1.2 CSS pixels on desktop.
  `SIZE` in `DinoRunner.tsx` scales the whole game (now 0.72).
  Sizes in cells are in `atlas.ts`. Anchors: objects stand on their bottom edge
  and are placed by their centre.
- `boxes` in `catalog.ts` are the parts that can be touched, as fractions of the
  picture. Rock piles, crate stacks, cacti and large spikes have two boxes so
  that they follow the outline.
- To replace a picture, keep its size and position in `world.webp`.

## The player

`docs/dino-sprites/player/build-frames.py` draws the frames from the full-size
characters in `/public`: idle 2, run 8, run and shoot 8, take-off, rise, air, fall,
landing 2, hit, and a four-frame fall at the end of a run. It lifts the old legs,
hands and baked-in shadow off the picture, draws jointed legs for each frame, and
bends the head, tail and clothes. The `gait` table gives each character its own
bounce, tail swing, stride and pace. Run it again after changing a character; it
also rewrites `frames.ts`.

`world.pose()` picks the frame and `world.stride` runs the legs, so the shooting
frames continue the same step. The arms reach from that frame's shoulders to the
weapon (`rig.ts`). `hero.ts` draws them in advance for 17 directions and four
stances: two while running, half recoil and full recoil. With `support` set, a
weapon is held in both hands; the Desert Eagle has none, so the near arm swings.
Muzzle flash and bullets start from the same `world.hold`.

Dust rises at the moment and place a foot comes down, and in a burst at take-off
and landing.

## The pets

`docs/dino-sprites/player/build-pets.py` gives each of the six pets (from
`pet-1..6.webp`) a strip of frames: run 8, rise, air, fall, landing and standing.
The pets are pixel art, so nothing is rotated or smoothed. Each leg is lifted off
the picture and sheared from its hip, so it slides forward and back a whole pixel
row at a time. Front and back legs take turns (the four-legged ones trot), and the
forward leg lifts. Tails bend from the root, the body bobs, and it squashes on
landing. The octopus has no legs: its tentacles sway row by row and gather with
each stroke. The baked-in shadow is taken off and drawn on the ground instead.
Run the script again after changing a pet; it also rewrites `pets.ts`.

`world.stepPet()` runs the pet's own stride, a little quicker than the dino's,
picks `world.petFrame`, and raises a puff of dust at each footfall. With reduced
motion the pet stands still like the dino.

## Where it runs

The ground lies at 78% of the hero, its original place, along the top of the stats
card. `findLane` in `DinoRunner.tsx` only ever raises it, by as much as it takes
for the card or the bottom ticker not to cover the track. The canvas is behind the
hero's text, ends just below the track, and lets clicks through. Flyers stay below
the name. On phones and tablets the scene has a strip of its own.

## Fairness

The dino never leaves its column and can only jump, so each danger is described
by when it crosses that column, for how long, and how high it is. An object books
that moment before it appears and is refused if there is not enough time to land
from one jump and start the next, assuming a speed boost is running. Being shot
never changes when something arrives. The tests prove the result by switching the
gun off and jumping everything.

If you change a size, a speed or a jump, run the tests: they fail when something
can no longer be avoided.

## Difficulty

`stage` runs smoothly from 0 to 3: 0 to 1 over the first 30 seconds, 1 to 2 over
the next 60, 2 to 3 over the 90 after that. It moves up to about a tenth faster
for a good run and steps back after each hit, when the world also slows for a
moment. World speed goes from 207 to 306 px/s (272 on phones, which show less of
the road), and a boost adds 18%.

A run is a series of **beats** laid out on one timeline, from the dino to the right
edge of the screen: a hurdle, a cluster, a sequence, a dinosaur, a pack, a flyer, a
flock, a mix, a hazard, a platform, or coins. `BEATS` in `catalog.ts` says how often
each comes, early and late. Every beat starts as soon as the previous one can
fairly be over, plus a pause that shrinks from 0.2-0.5 s to 0.02-0.1 s. A dinosaur
is often followed straight away by a hurdle, so the road between them is never bare.
Hurdles of every height come in from the first seconds (tall cacti, spikes and
barriers a little later), and clusters mix low and tall ones. Coins follow jump arcs
over most hurdles, and between beats they come in a wave from low to high.

What fills a beat is dealt from decks (`GROUND`, `AIR`, `HURDLES`, `PLATFORMS`,
`HAZARDS`). Each card gains credit every deal and the richest is played, so all of
them come round in proportion to `weight`, rare ones included, and the same card is
hardly ever dealt twice running. Chance only shuffles the order. A new card goes to
the front of its deck when its `stage` is reached.

A run opens with dinosaurs. Dinosaurs and flyers take turns (`takeTurns`): a flyer
waits until no dinosaur is on its way, and every flyer attacks. Lighter dinosaurs
often run in pairs that are cleared in one jump.

## Cost

Everything lives in fixed pools. Artwork is scaled once per screen size, then
each object is one `drawImage`, and the player four. Hearts and score are kept as
one picture and redrawn when they change. High-refresh screens draw every second frame. The
loop stops off-screen, in background tabs and during the intro. If a machine
stays below about 35 frames a second, `world.calm` drops most particles.

## Checking it

```
node --test tests/dino-world.test.mjs
```

Building with `NEXT_PUBLIC_DINO_QA=1` puts the running game on the canvas element
as `canvas.world`, so a browser test can set `world.heat` or call
`world.addEnemy("crusher")`. Normal builds leave this out.
