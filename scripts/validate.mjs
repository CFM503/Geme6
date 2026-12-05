import assert from 'node:assert/strict';
import { TEST2_WEAPONS, TEST2_PRESETS, TEST2_STRIKE_MODES, buildTest2CustomLevel } from '../src/levels/smashCatalog.js';
import { BeatAudioEngine } from '../src/core/BeatAudioEngine.js';

const VALID_GESTURES = new Set([
  'CLAP', 'POINT', 'KNOCK', 'SLAP', 'PUNCH',
  'SLAM', 'SHAKE', 'THROW', 'WALK', 'WIPE',
  'JUMP_DUCK', 'DODGE',
]);

// 1. Validate 9 realistic weapons & 8 built-in stress presets
assert.equal(TEST2_WEAPONS.length, 9, `Expected 9 realistic weapons, got ${TEST2_WEAPONS.length}`);
assert.equal(new Set(TEST2_WEAPONS.map((w) => w.id)).size, 9, 'Duplicate weapon IDs detected');
assert.equal(TEST2_PRESETS.length, 8, `Expected 8 realistic stress presets, got ${TEST2_PRESETS.length}`);
assert.equal(new Set(TEST2_PRESETS.map((p) => p.id)).size, 8, 'Duplicate preset IDs detected');

// 2. Validate all 13 beat strike modes produce clean non-overlapping beat tracks
for (const m of TEST2_STRIKE_MODES) {
  const custom = buildTest2CustomLevel({
    strikeMode: m.id,
    weaponId: TEST2_WEAPONS[0].id,
    bpm: 120,
    subjectType: 'PERSON',
  });
  assert.ok(custom.segments.length >= 2, `Strike mode ${m.id} has too few segments`);
  let prev = 0;
  let hits = 0;
  for (const seg of custom.segments) {
    assert.ok(seg.startBeat >= prev, `Strike mode ${m.id} overlapping segment`);
    assert.ok(VALID_GESTURES.has(seg.gesture), `Invalid gesture ${seg.gesture}`);
    prev = seg.startBeat + seg.durationBeats;
    if (seg.mode === 'PLAY') hits += seg.events.length;
  }
  assert.ok(hits >= 8, `Strike mode ${m.id} has too few hits (${hits})`);
}
console.log(`✅ Game6 PhotoSmash validated (${TEST2_WEAPONS.length} realistic weapons, ${TEST2_PRESETS.length} stress presets, ${TEST2_STRIKE_MODES.length} strike modes!).`);

// 3. Validate tempo map accuracy
const audio = new BeatAudioEngine();
audio._buildTempoMap(120, [{ beat: 16, bpm: 140 }]);
for (const b of [0, 4, 15.5, 16, 20.5]) {
  const sec = audio.beatToSec(b);
  const back = audio.secToBeat(sec);
  assert.ok(Math.abs(back - b) < 1e-9, `Tempo drift at beat ${b}`);
}
console.log('✅ Piecewise tempo map round-trip precision verified (< 1e-9).');
