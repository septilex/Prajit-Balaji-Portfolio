// Plays the real game simulation, without a browser, for hours of game time.
// Run with: node --test tests/dino-world.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const cache = {};
function load(file) {
  if (cache[file]) return cache[file].exports;
  const source = fs.readFileSync(file, "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const mod = (cache[file] = { exports: {} });
  new Function("exports", "require", "module", outputText)(mod.exports, (name) => load(path.join(path.dirname(file), `${name}.ts`)), mod);
  return mod.exports;
}
const components = path.join(import.meta.dirname, "../components");
const { DinoWorld, GRAVITY, MAX_HEARTS } = load(path.join(components, "dino/world.ts"));
const { ENEMIES, PROPS, ITEMS, COMBOS, SEQUENCES, GROUND, AIR, HURDLES, PLATFORMS, HAZARDS } = load(path.join(components, "dino/catalog.ts"));
const { ATLAS } = load(path.join(components, "dino/atlas.ts"));
const { BODIES, FRAME, MOVES } = load(path.join(components, "dino/frames.ts"));
const { PETS, PET_FRAME, PET_MOVES } = load(path.join(components, "dino/pets.ts"));
const { AIMS, ARM, STANCES, holdAt } = load(path.join(components, "dino/rig.ts"));
const { WEAPONS } = load(path.join(components, "dinoSprites.ts"));

const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// What DinoRunner works out for real screen sizes.
const SCREENS = {
  "desktop 1920": { W: 1920, H: 1080, ground: 796, px: 1.8, inline: false },
  "laptop 1366": { W: 1366, H: 804, ground: 594, px: 1.8, inline: false },
  "small desktop 1200": { W: 1200, H: 800, ground: 640, px: 1.44, inline: false },
  "tablet 820": { W: 820, H: 320, px: 1.8, inline: true },
  "phone 390": { W: 780, H: 300, px: 1.584, inline: true },
  "phone 360": { W: 720, H: 300, px: 1.584, inline: true },
};
function layoutFor({ W, H, ground, px, inline }) {
  const dinoH = 34 * px, dinoW = dinoH * 1.04, petH = dinoH * 0.6, petW = petH * 1.15;
  const rest = inline ? Math.max(W * 0.12, petW + px * 10 + 12) : W * 0.12;
  return { W, H, ground: ground ?? Math.round(H * 0.78), px, inline, rest, dinoW, dinoH, petW, petH, gunW: px * 16, gunH: px * 8 };
}
function create(screen, options = {}) {
  const world = new DinoWorld({ weapon: WEAPONS.ak47, random: seeded(1), ...options });
  world.setLayout(layoutFor(SCREENS[screen]));
  return world;
}
const run = (world, seconds, each, fps = 60) => {
  for (let i = 0; i < seconds * fps; i++) { world.update(1 / fps); if (each) each(i / fps); }
};
/** A world with nothing in it but what the test adds. */
function empty(screen = "desktop 1920", options) {
  const world = create(screen, options);
  world.direct = () => {};
  world.clear();
  world.entrance = 1;
  return world;
}

// ── The player ──────────────────────────────────────────────────────────────
test("all ten dinos have every drawn frame, and shoulders that move with it", () => {
  assert.equal(BODIES.length, 10);
  const frames = Object.values(MOVES).flat();
  assert.deepEqual([...frames].sort((a, b) => a - b), frames.map((_, i) => i), "frames are used once each");
  assert.equal(MOVES.run.length, 8);
  assert.equal(MOVES.shoot.length, 8);
  BODIES.forEach((body, i) => {
    assert.equal(body.joints.length, frames.length);
    const heights = new Set(MOVES.run.map((f) => body.joints[f][1]));
    assert.ok(heights.size >= 4, `dino ${i + 1} bounces as it runs`);
    assert.ok(fs.existsSync(path.join(components, `../public/sprites/runner/hero-${i + 1}.webp`)));
  });
  assert.equal(new Set(BODIES.map((b) => `${b.bounce}/${b.cadence}`)).size, 10, "each moves in its own way");
});

test("hands reach the weapon for every dino, weapon, direction and recoil", () => {
  const hold = { x: 0, y: 0, angle: 0 };
  for (const [name, weapon] of Object.entries(WEAPONS)) for (let skin = 0; skin < 10; skin++) {
    const [nx, ny, fx, fy] = BODIES[skin].joints[0], gunW = weapon.width * 5, gunH = gunW * 0.45;
    for (let aim = 0; aim < AIMS; aim++) for (let stance = 0; stance < STANCES; stance++) {
      holdAt(skin, weapon, aim, stance, hold);
      const where = `${name}, dino ${skin + 1}, aim ${aim}, stance ${stance}`;
      const away = weapon.support ? Math.hypot(hold.x, hold.y) : Math.hypot(hold.x - (fx - nx), hold.y - (fy - ny));
      assert.ok(away <= ARM * 2 + 4, `${where}: grip ${away.toFixed(1)} away`);
      if (!weapon.support) continue;
      const ux = (weapon.support[0] - weapon.grip[0]) * gunW, uy = (weapon.support[1] - weapon.grip[1]) * gunH, c = Math.cos(hold.angle), s = Math.sin(hold.angle);
      const far = Math.hypot(hold.x + ux * c - uy * s - (fx - nx), hold.y + ux * s + uy * c - (fy - ny));
      assert.ok(far <= ARM * 2 + 8, `${where}: support ${far.toFixed(1)} away`);
    }
  }
});

test("legs alternate, dust rises where feet land, and every movement is shown", () => {
  const seen = new Set();
  let puffs = 0, contacts = 0, last = 0;
  for (let skin = 0; skin < 10; skin++) {
    const world = new DinoWorld({ weapon: WEAPONS.ak47, random: seeded(skin + 1) });
    world.setLayout({ ...layoutFor(SCREENS["laptop 1366"]), skin });
    const kick = world.dust.bind(world);
    world.dust = (x, y, vx, strength) => {
      const { ground, rest, dinoW } = world.layout;
      if (world.entrance === 1 && y > ground + world.dino.y - 3 && x > rest - 5 && x < rest + dinoW * 1.1) puffs++;
      kick(x, y, vx, strength);
    };
    run(world, 40, () => {
      seen.add(world.frame);
      if (world.stride < last || (last < 0.5 && world.stride >= 0.5)) contacts++;
      last = world.stride;
      const k = world.layout.dinoH / 170, [x, y] = BODIES[skin].joints[world.frame];
      const reach = Math.hypot(world.hold.x - world.dinoX - x * k, world.hold.y - world.layout.ground - world.dino.y - (y - FRAME.sole) * k);
      assert.ok(reach < 70 * k, "the weapon never leaves the hands");
    });
    world.safe = world.shield = 0; world.hurt(1, "test"); run(world, 0.3, () => seen.add(world.frame));
    world.safe = world.shield = 0; world.hurt(3, "test"); run(world, 4, () => seen.add(world.frame));
  }
  assert.ok(contacts > 1000 && puffs > contacts, `${contacts} steps, ${puffs} puffs`);
  for (const [name, frames] of Object.entries(MOVES)) {
    if (name === "idle") assert.ok(frames.some((f) => seen.has(f)), "stands for a moment before a new run");
    else for (const f of frames) assert.ok(seen.has(f), `${name} frame ${f} never shown`);
  }
  const still = create("laptop 1366");
  still.entrance = 1; still.stand();
  assert.equal(still.frame, MOVES.idle[0]);
  assert.ok(Math.abs(still.hold.angle) < 0.3 && still.hold.x > still.dinoX, "at rest the weapon is level and in its hands");
});

test("the pet runs on its own legs: steps, jumps, lands, and stands still", () => {
  const seen = new Set();
  let steps = 0, puffs = 0;
  for (let skin = 0; skin < 6; skin++) {
    const world = new DinoWorld({ weapon: WEAPONS.ak47, random: seeded(skin + 7) });
    world.setLayout({ ...layoutFor(SCREENS["laptop 1366"]), skin });
    const kick = world.dust.bind(world);
    world.dust = (x, y, vx, strength) => {
      const { petW } = world.layout;
      if (world.entrance === 1 && !world.pet.air && x >= world.petX && x <= world.petX + petW) puffs++;
      kick(x, y, vx, strength);
    };
    let last = 0;
    run(world, 30, () => {
      seen.add(world.petFrame);
      if (world.petStride < last) steps++;
      last = world.petStride;
    });
  }
  for (const [name, frames] of Object.entries(PET_MOVES)) {
    if (name !== "idle") for (const f of frames) assert.ok(seen.has(f), `pet ${name} frame ${f} never shown`);
  }
  // Quicker steps than the dino's 2.35 a second, at a pace of at least 1.
  assert.ok(steps > 6 * 30 * 2.35, `${steps} pet strides`);
  assert.ok(puffs > steps, `${puffs} puffs from the pet's feet`);
  const still = create("laptop 1366");
  still.entrance = 1; still.stand();
  assert.equal(still.petFrame, PET_MOVES.idle[0]);
  assert.equal(PETS.length, 6);
  for (const pet of PETS) assert.equal(pet.cell, pet.width + PET_FRAME.x * 2, "frames are the picture plus a margin each side");
  assert.equal(Math.max(...Object.values(PET_MOVES).flat()) + 1, PET_FRAME.frames);
});

test("every object has artwork, and its touchable parts stay inside it", () => {
  for (const [name, spec] of [...Object.entries(ENEMIES), ...Object.entries(PROPS), ...Object.entries(ITEMS)]) {
    assert.ok(ATLAS[name], `${name} has no sprite`);
    for (const box of spec.boxes ?? (spec.box ? [spec.box] : [])) {
      assert.ok(box[0] >= 0 && box[1] >= 0 && box[2] <= 1 && box[3] <= 1 && box[0] < box[2] && box[1] < box[3], `${name} ${box}`);
    }
  }
  assert.equal(Object.keys(ENEMIES).length, 18);
  assert.equal(Object.keys(PROPS).length, 23);
  assert.equal(Object.keys(ITEMS).length, 5);
});

// The key fairness check: with the gun switched off nothing is ever removed, so
// every danger has to be jumped. The dino has the same single jump a person has.
for (const screen of Object.keys(SCREENS)) {
  test(`nothing is unavoidable, even unarmed: ${screen}`, () => {
    for (let seed = 1; seed <= 8; seed++) {
      const world = create(screen, { random: seeded(seed * 97), unarmed: true });
      // Shields and boosts would hide mistakes, so count hits without shields.
      run(world, 420, () => { world.shield = 0; });
      assert.deepEqual(world.stats.hurtBy, {}, `seed ${seed} at stage ${world.stage.toFixed(1)}`);
      assert.ok(world.stage > 2.95, "reached the hardest stage");
    }
  });
}

test("still avoidable at 30 and 144 frames a second, and with uneven frames", () => {
  for (const [label, frame] of [["30", () => 1 / 30], ["144", () => 1 / 144], ["uneven", (r) => (r() < 0.05 ? 0.05 : 0.008 + r() * 0.02)]]) {
    const world = create("desktop 1920", { random: seeded(5), unarmed: true }), jitter = seeded(9);
    for (let time = 0; time < 400;) { const dt = frame(jitter); world.shield = 0; world.update(dt); time += dt; }
    assert.deepEqual(world.stats.hurtBy, {}, label);
  }
});

test("every single object can be cleared at the slowest and fastest pace", () => {
  for (const screen of ["desktop 1920", "phone 390"]) {
    for (const [stage, boosted] of [[0, false], [3, false], [3, true]]) {
      const things = [
        ...Object.keys(PROPS).filter((k) => k !== "hanging").map((k) => [k, (w) => w.addProp(k)]),
        ...Object.keys(ENEMIES).map((k) => [k, (w) => w.addEnemy(k)]),
        ...COMBOS.map((c) => [c.join("+"), (w) => w.addCombo(c)]),
      ];
      for (const [name, add] of things) {
        const world = empty(screen, { unarmed: true });
        const hold = () => { world.heat = stage * 60; world.stage = stage; if (boosted) world.boost = 1; };
        hold(); run(world, 2, hold);
        assert.ok(add(world), `${name} can appear at stage ${stage}`);
        run(world, 18, hold);
        assert.deepEqual(world.stats.hurtBy, {}, `${name} on ${screen}, stage ${stage}, boosted ${boosted}`);
      }
    }
  }
});

test("every danger really does hurt someone who does nothing", () => {
  const harmless = new Set(["boostPad", "boostPlatform", "spring", "hanging", "portal"]);
  for (const screen of ["desktop 1920", "phone 390"]) {
    for (const kind of [...Object.keys(PROPS), ...Object.keys(ENEMIES)]) {
      if (kind === "hanging") continue;
      const world = empty(screen, { unarmed: true });
      world.stage = 2; world.heat = 90;
      assert.ok(PROPS[kind] ? world.addProp(kind) : world.addEnemy(kind), kind);
      run(world, 14, () => { world.idle = 0; });
      if (harmless.has(kind)) assert.equal(world.stats.hurt, 0, `${kind} is friendly`);
      else assert.ok(world.stats.hurt >= 1, `${kind} on ${screen} should hurt`);
      if (kind === "magma") assert.equal(world.hearts, MAX_HEARTS - 2, "magma costs two hearts");
    }
  }
});

test("a person has a fair margin: jumps up to 80 ms early or late", () => {
  // Presses jump where the ideal take-off would be, plus or minus an error.
  let hurdles = 0, hurt = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const random = seeded(seed * 31), world = create("desktop 1920", { random: seeded(seed), unarmed: true });
    let error = 0, last = null;
    run(world, 300, () => {
      world.shield = 0; world.hearts = MAX_HEARTS; world.idle = Math.min(world.idle, 5);
      const next = world.nextCrossing(0);
      if (!next || next.mode === "busy") return;
      if (next !== last) { last = next; error = (random() * 2 - 1) * 0.08; hurdles++; }
      const lead = next.mode === "land" ? world.landing(next.height).time : world.jumpForce(next, 0.1) / GRAVITY;
      if (!world.dino.air && (next.at - world.t) / world.pace <= lead + error) world.jump();
    });
    hurt += world.stats.hurt;
  }
  assert.ok(hurdles > 700, `${hurdles} hurdles met`);
  assert.ok(hurt / hurdles < 0.03, `${hurt} of ${hurdles} missed`);
});

test("each visitor moves in its own way", () => {
  const paths = {};
  for (const kind of Object.keys(ENEMIES)) {
    const world = empty("desktop 1920", { unarmed: true });
    world.stage = 2.5; world.heat = 130;
    const e = world.addEnemy(kind), points = [];
    let bolts = 0, seen = new Set();
    run(world, 9, () => {
      if (e.active) { points.push([e.x, e.y]); seen.add(e.phase); }
      bolts = Math.max(bolts, world.bolts.filter((b) => b.active).length);
    });
    const ground = world.layout.ground - e.h / 2;
    paths[kind] = { high: Math.min(...points.map((p) => p[1])), low: Math.max(...points.map((p) => p[1])), ground, seconds: points.length / 60, bolts, seen, points };
  }
  for (const kind of ["bird", "hawk", "buzzer", "ptera"]) {
    assert.ok(paths[kind].high < paths[kind].ground - 140, `${kind} arrives high`);
    assert.ok(paths[kind].low > paths[kind].ground - 40, `${kind} comes down to the dino`);
    assert.ok(paths[kind].low < paths[kind].ground, `${kind} never touches the ground`);
  }
  assert.ok(paths.drone.low < paths.drone.ground - 66 * SCREENS["desktop 1920"].px, `drones keep their height: ${(paths.drone.ground - paths.drone.low).toFixed(0)} px above the ground`);
  assert.ok(paths.drone.bolts > 0 && paths.turret.bolts > 0, "drones and turrets shoot");
  assert.ok(paths.robo.seen.has("windup"), "robo warns before it charges");
  assert.ok(paths.spikyBall.ground - paths.spikyBall.high > 30, "the ball bounces");
  assert.equal(paths.rollingRock.high, paths.rollingRock.low, "the rock stays on the ground");
  const slowToFast = ["stego", "crusher", "armoured", "shell", "spiked", "ice", "raptor", "runner"];
  for (let i = 1; i < slowToFast.length; i++) assert.ok(paths[slowToFast[i]].seconds < paths[slowToFast[i - 1]].seconds, `${slowToFast[i]} is faster than ${slowToFast[i - 1]}`);
  const turns = paths.buzzer.points.slice(1, -1).filter((p, i) => (p[1] - paths.buzzer.points[i][1]) * (paths.buzzer.points[i + 2][1] - p[1]) < 0).length;
  assert.ok(turns >= 6, "the buzzer zigzags");
});

test("all three weapons bring down everything that can be shot, in proportion to its health", () => {
  for (const [name, weapon] of Object.entries(WEAPONS)) {
    for (const [kind, spec] of Object.entries(ENEMIES)) {
      let fired = 0;
      const world = empty("desktop 1920", { weapon, onShot: () => fired++ });
      const e = world.addEnemy(kind);
      e.touched = true; // out of reach, so only the gun decides
      run(world, 12);
      if (!spec.health) { assert.equal(fired, 0, `${name} leaves ${kind} alone`); continue; }
      if (kind === "shell") { assert.ok(fired > weapon.rounds * spec.health, "a tucked-in shell takes more"); continue; }
      assert.equal(world.stats.kills, 1, `${name} defeats ${kind}`);
      assert.equal(fired, spec.health * weapon.rounds, `${name} rounds for ${kind}`);
      assert.equal(e.active, false, `${kind} finished falling apart`);
    }
  }
});

test("collectibles register, and power-ups last as long as they say", () => {
  for (const kind of Object.keys(ITEMS)) {
    const world = empty();
    world.hearts = 2;
    const before = world.score;
    assert.ok(world.addItem(kind));
    run(world, 11);
    assert.equal(world.stats.taken[kind], 1, `${kind} collected`);
    assert.ok(world.score - before >= ITEMS[kind].points, `${kind} scores`);
    if (kind === "heart") assert.equal(world.hearts, 3);
  }
  const shield = empty("desktop 1920", { unarmed: true });
  shield.addItem("shield", shield.t + 1);
  run(shield, 1.2);
  assert.ok(shield.shield > 6.5);
  shield.addEnemy("runner");
  run(shield, 5.5, () => { shield.idle = 0; });
  assert.equal(shield.stats.hurt, 0, "the shield protects");
  run(shield, 1.5);
  assert.equal(shield.shield, 0, "and runs out after seven seconds");

  const speed = empty();
  run(speed, 1);
  const pace = speed.pace;
  speed.addItem("speed", speed.t + 1);
  run(speed, 3.5);
  assert.ok(speed.pace > pace * 1.2, "faster");
  run(speed, 5);
  assert.equal(speed.boost, 0);
  assert.ok(speed.pace < pace * 1.1, "and back to normal");
});

test("platforms, springs, pads and portals do what they are for", () => {
  for (const screen of ["desktop 1920", "tablet 820", "phone 390"]) {
    for (const stage of [0, 1.5, 3]) {
      const make = () => { const w = empty(screen); w.stage = stage; w.heat = stage * 60; run(w, 2, () => { w.stage = stage; }); return w; };
      for (const kind of ["platform", "movingPlatform", "boostPad", "boostPlatform"]) {
        const world = make(), p = world.addProp(kind);
        let boosted = false;
        run(world, 14, () => { world.stage = stage; boosted ||= world.boost > 0; });
        assert.ok(p.ridden, `landed on ${kind}, ${screen}, stage ${stage}`);
        if (PROPS[kind].type === "step") assert.ok(boosted, `${kind} speeds up`);
      }
      const world = make();
      world.addProp("spring");
      const plank = world.props.find((p) => p.active && p.kind === "hanging");
      let top = 0;
      run(world, 15, () => { world.stage = stage; top = Math.min(top, world.dino.y); });
      assert.ok(-top > world.layout.dinoH * 1.9, "springs throw higher than any jump");
      assert.ok(plank.ridden, `the bounce lands on the hanging platform, ${screen}, stage ${stage}`);
      assert.ok(world.stats.taken.gem === 1, "and reaches the gem");

      const bonus = make();
      bonus.addProp("portal");
      run(bonus, 18, () => { bonus.stage = stage; });
      assert.ok((bonus.stats.taken.coin ?? 0) >= 12, `portal coins ${bonus.stats.taken.coin}`);
    }
  }
});

test("falling into a gap, losing every heart and starting again", () => {
  const world = empty();
  world.addProp("gap");
  run(world, 12, () => { world.idle = 0; });
  assert.equal(world.stats.hurtBy.gap, 1);
  assert.ok(!world.dino.air && Math.abs(world.dino.y) < 0.01, "climbed out");
  world.mine = true; world.score = 500; world.hearts = 1; world.safe = 0;
  world.hurt(1, "test");
  assert.ok(world.over > 0 && world.best >= 500);
  run(world, 4);
  assert.equal(world.stats.runs, 1);
  assert.equal(world.hearts, MAX_HEARTS);
  assert.ok(world.score < 50 && world.stage < 0.2, "difficulty starts over");
});

/** Counts each object once, when it first comes onto the screen in ordinary play. */
function watch(world, seconds, each) {
  const known = new WeakMap(), log = [];
  run(world, seconds, (time) => {
    let visible = 0;
    for (const o of [...world.enemies, ...world.props]) {
      if (!o.active || o.x < 0 || o.x > world.layout.W) continue;
      visible++;
      const id = o.kind + (o.serial ?? o.at);
      if (known.get(o) === id) continue;
      known.set(o, id);
      log.push({ kind: o.kind, time });
    }
    each?.(time, visible);
  });
  return log;
}
const ALL = [...GROUND, ...AIR, ...HURDLES, ...PLATFORMS, ...HAZARDS];

test("the decks hold the whole catalogue", () => {
  assert.equal(GROUND.length, 10); assert.equal(AIR.length, 5); assert.equal(HURDLES.length, 14);
  assert.deepEqual([...ALL, "hanging"].sort(), [...Object.keys(ENEMIES), ...Object.keys(PROPS)].sort());
});

for (const screen of ["desktop 1920", "laptop 1366", "phone 390"]) {
  test(`every object comes on screen in every ordinary run: ${screen}`, () => {
    // Nothing is placed by the test: this is the director, with chance left to chance.
    for (let game = 0; game < 10; game++) {
      const world = create(screen, { random: Math.random, weapon: Object.values(WEAPONS)[game % 3] });
      const seen = new Set(watch(world, 240).map((o) => o.kind));
      assert.deepEqual([...ALL, "hanging"].filter((kind) => !seen.has(kind)), [], "missing after four minutes");
      assert.equal(world.stats.hurt, 0, "left alone, it never comes to harm");
    }
  });
}

test("busy from the first seconds, busier later, and never empty for long", () => {
  for (const screen of ["desktop 1920", "phone 390"]) {
    const early = [], late = [];
    for (let seed = 1; seed <= 10; seed++) {
      const world = create(screen, { random: seeded(seed * 13) });
      let gap = 0, longest = 0, most = 0;
      const log = watch(world, 240, (time, visible) => { gap = visible ? 0 : gap + 1 / 60; longest = Math.max(longest, gap); most = Math.max(most, visible); });
      assert.ok(longest < 3.2, `${screen}: ${longest.toFixed(1)} s of nothing`);
      assert.ok(most <= 24, `${most} at once is a crowd`);
      const first = (kinds) => log.find((o) => kinds.includes(o.kind)).time;
      assert.ok(first(GROUND) < 0.1 && first(HURDLES) < 4 && first(AIR) < 20, `dinosaurs at once ${first(GROUND)}, hurdles ${first(HURDLES)}, flyers later ${first(AIR)}`);
      early.push(log.filter((o) => o.time < 30).length * 2);
      late.push(log.filter((o) => o.time >= 180).length);
    }
    const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
    assert.ok(mean(early) > 48, `${screen}: ${mean(early)} a minute at first`);
    assert.ok(mean(late) > mean(early) * 1.1, // the opening is dense already: dinosaurs from the first second
       `${screen}: ${mean(late)} a minute later`);
  }
});

test("flyers only come when no dinosaur is on its way, and none of them just passes by", () => {
  for (const screen of ["desktop 1920", "phone 390"]) for (let seed = 1; seed <= 6; seed++) {
    const world = create(screen, { random: seeded(seed * 7) }), met = new Set();
    let flyers = 0;
    run(world, 200, () => {
      const ahead = world.enemies.filter((e) => e.active && e.x > world.column && e.phase !== "leave" && e.flash <= 0);
      const walks = ahead.filter((e) => GROUND.includes(e.kind)), flies = ahead.filter((e) => AIR.includes(e.kind));
      assert.ok(!walks.length || !flies.length, `${screen}: ${walks[0]?.kind} and ${flies[0]?.kind} together`);
      for (const e of flies) if (!met.has(e.serial)) { met.add(e.serial); flyers++; assert.ok(world.crossings.some((c) => c.owner === e), "it is after the dino"); }
    });
    assert.ok(flyers >= 5, `${flyers} flyers in 200 seconds`);
  }
});

test("dinosaurs keep changing, and come in pairs too", () => {
  const world = create("desktop 1920", { random: seeded(21) });
  const order = watch(world, 300).filter((o) => GROUND.includes(o.kind)), tally = {};
  for (const { kind } of order) tally[kind] = (tally[kind] ?? 0) + 1;
  assert.ok(order.length > 70, `${order.length} dinosaurs in five minutes`);
  for (const kind of GROUND) assert.ok(tally[kind] >= 3 && tally[kind] < order.length * 0.3, `${kind}: ${tally[kind]} of ${order.length}`);
  let repeats = 0;
  for (let i = 1; i < order.length; i++) if (order[i].kind === order[i - 1].kind) repeats++;
  assert.ok(repeats < order.length * 0.2, `${repeats} repeats`);
});

test("a pair stays dangerous until both are gone", () => {
  const world = empty("desktop 1920", { unarmed: true });
  const lead = world.addEnemy("raptor", 0, "spiked"), other = lead.twin;
  assert.equal(world.crossings.length, 1, "one jump for the two of them");
  world.defeat(lead, true);
  assert.equal(world.crossings.length, 1); assert.equal(world.crossings[0].owner, other);
  run(world, 9);
  assert.equal(world.stats.hurt, 0, "the one left over is still jumped");
  const again = empty("desktop 1920", { unarmed: true }), a = again.addEnemy("ice", 0, "runner"), b = a.twin;
  again.defeat(b, true); again.defeat(a, true);
  assert.equal(again.crossings.length, 0);
});

test("the world speeds up smoothly, up to a limit, and eases off after a hit", () => {
  for (const [screen, top] of [["desktop 1920", 1.7], ["phone 390", 1.51]]) {
    const world = create(screen, { random: seeded(3) });
    let last = 0, biggest = 0;
    const at = {};
    run(world, 420, (time) => {
      world.boost = 0;
      if (time > 3) biggest = Math.max(biggest, Math.abs(world.pace - last));
      last = world.pace;
      for (const mark of [5, 30, 90, 180, 419]) if (time >= mark && !at[mark]) at[mark] = world.pace;
    });
    assert.ok(at[5] >= 1.15 && at[5] < 1.2, `opens 15% faster: ${at[5]}`);
    assert.ok(at[30] > at[5] + 0.05 && at[90] > at[30] + 0.05 && at[180] > at[90] + 0.03, JSON.stringify(at));
    assert.ok(at[419] <= top + 0.01, `limit ${at[419]}`);
    assert.ok(biggest < 0.02, "no sudden steps");
    const heat = world.heat;
    world.shield = world.safe = 0;
    world.hurt(1, "test");
    run(world, 1, () => { world.boost = 0; });
    assert.ok(world.pace < at[419] * 0.96 && world.heat < heat, "a moment to recover");
  }
});

test("Space: a second jump in mid-air, early and late presses count", () => {
  const world = empty();
  run(world, 1);
  world.score = 900; world.heat = 150;
  world.jump();
  assert.ok(world.dino.air && world.mine && world.score === 0 && world.heat <= 10, "taking over starts one's own run");
  run(world, 0.2);
  world.jump();
  assert.ok(world.dino.vy < -480, "a second press jumps again");
  run(world, 0.1); const height = world.dino.y, speed = world.dino.vy;
  world.jump();
  assert.ok(world.dino.y === height && world.dino.vy === speed, "but there is no third");
  while (world.dino.vy < 0 || -world.dino.y > 25) world.update(1 / 120);
  world.jump(); // just before landing
  run(world, 0.12);
  assert.ok(world.dino.air && world.dino.vy < 0, "jumps again on landing");
  run(world, 2); assert.ok(!world.dino.air, "and only once");
  // Stepping off a platform leaves an instant in which a jump still works.
  const edge = empty();
  edge.addProp("platform", edge.t + 4);
  let stood = false;
  for (let i = 0; i < 900; i++) { edge.update(1 / 60); if (!edge.dino.air && edge.dino.y < -20) stood = true; if (stood && edge.dino.air) break; }
  assert.ok(stood && edge.dino.vy >= 0);
  edge.jump();
  assert.ok(edge.dino.vy < -500, "a late press at the edge");
});

test("a double jump goes clearly higher, whenever it is pressed, and stays in the scene", () => {
  for (const screen of Object.keys(SCREENS)) {
    const top = (again) => {
      const world = empty(screen); let highest = 0, landed = false;
      run(world, 1); world.jump();
      for (let i = 0; i < 240; i++) {
        if (i === again) world.jump();
        world.update(1 / 120); highest = Math.max(highest, -world.dino.y);
        if (i > 5 && !world.dino.air) landed = true;
      }
      assert.ok(landed, "comes down again");
      assert.ok(highest <= world.layout.ground - world.layout.dinoH * 0.9, `${screen}: head stays in the picture`);
      return highest;
    };
    const single = top(-1);
    for (const again of [12, 24, 36, 48]) assert.ok(top(again) > single * 1.3, `${screen}, again after ${again / 120}s: ${top(again)} against ${single}`);
  }
});

test("only a person's run can become the best score", () => {
  const saved = [], make = () => { const w = empty("desktop 1920", { onBest: (n) => saved.push(n) }); w.best = 100; return w; };
  const auto = make(); auto.score = 5000; auto.hearts = 1; auto.hurt(1, "test");
  assert.deepEqual([auto.best, saved], [100, []]);
  const person = make(); person.jump(); person.safe = 0; person.score = 640; person.hearts = 1; person.hurt(1, "test");
  assert.deepEqual([person.best, saved, person.record], [640, [640], true]);
  const left = make(); left.jump(); left.score = 300; run(left, 9);
  assert.ok(left.auto && !left.mine && left.best >= 300, "kept when the autopilot takes over again");
});

test("pools never run dry and nothing piles up", () => {
  const world = create("desktop 1920", { random: seeded(8), unarmed: true });
  world.setLayout(layoutFor({ W: 2560, H: 1300, ground: 1250, px: 1.8, inline: false }));
  let enemies = 0, props = 0, items = 0, booked = 0;
  const count = (list) => list.filter((o) => o.active).length;
  run(world, 420, () => {
    world.shield = 0;
    enemies = Math.max(enemies, count(world.enemies)); props = Math.max(props, count(world.props));
    items = Math.max(items, count(world.items)); booked = Math.max(booked, world.crossings.length);
  });
  assert.ok(enemies <= 24 && props < 40 && items < 64 && booked < 40, `${enemies} ${props} ${items} ${booked}`);
  assert.deepEqual(world.stats.hurtBy, {});
});

test("every sequence can be cleared at full speed", () => {
  for (const names of SEQUENCES) {
    const world = empty("desktop 1920", { unarmed: true });
    const hold = () => { world.heat = 180; world.stage = 3; };
    hold(); run(world, 2, hold);
    let from = world.t + 2;
    for (const name of names) { const p = world.propAfter(name, from); assert.ok(p, name); const c = world.crossings.at(-1); from = c.at + c.after + 0.36; }
    run(world, 16, () => { hold(); world.shield = 0; });
    assert.deepEqual(world.stats.hurtBy, {}, names.join(" "));
  }
});
