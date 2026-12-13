import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFilmState,
  getFrameRect,
  getLandingTransform,
  getPlateRect,
  getUiTimings,
  getUnit,
} from './timeline';

test('scaling unit matches 1440x810 desktop frame and 1px mobile', () => {
  assert.equal(getUnit(1440, 810), 1);
  assert.equal(getUnit(1440, 900), 1);
  assert.equal(getUnit(2880, 1620), 2);
  assert.equal(getUnit(768, 1024), 1);
  assert.equal(getUnit(390, 844), 1);
});

test('film timeline transitions through clips A, B, and C without exceeding 3.3s on C', () => {
  const aMid = getFilmState(0, 2.0, false, false);
  assert.equal(aMid.clip, 'A');
  assert.equal(aMid.time, 2.0);

  const aReduced = getFilmState(0, 0.2, false, true);
  assert.equal(aReduced.clip, 'A');
  assert.equal(aReduced.time, 4.24);

  const bStart = getFilmState(0.015, 4.24, true, false);
  assert.equal(bStart.clip, 'B');
  assert.equal(bStart.seamClip, 'A');
  assert.ok(bStart.seamAlpha > 0.8 && bStart.seamAlpha < 1);

  const bHold = getFilmState(0.45, 4.24, true, false);
  assert.equal(bHold.clip, 'B');
  assert.equal(bHold.time, 4.2);

  const cStart = getFilmState(0.56, 4.24, true, false);
  assert.equal(cStart.clip, 'C');
  assert.equal(cStart.seamClip, 'B');
  assert.ok(cStart.seamAlpha > 0.5);

  const cEnd = getFilmState(0.98, 4.24, true, false);
  assert.equal(cEnd.clip, 'C');
  assert.equal(cEnd.time, 3.3);
});

test('landing transform places bottom bun on TRUFFLE plinth top at s >= 0.85', () => {
  const frame = getFrameRect(0.85, 1440, 810);
  const plate = getPlateRect(1440, 810);
  const land = getLandingTransform(0.85, frame, plate);

  assert.equal(land.active, true);
  assert.equal(land.land, 1);
  assert.ok(Math.abs(land.cx - (plate.x + 0.4155 * plate.w)) < 1e-6);

  const bottomBunY = land.dy + 0.833 * land.dh;
  const plinthTopY = plate.y + 0.808 * plate.h;
  assert.ok(Math.abs(bottomBunY - plinthTopY) < 1e-6);

  const burgerWidthOnPlate = 0.346 * land.dw;
  assert.ok(Math.abs(burgerWidthOnPlate - 0.151 * plate.w) < 1e-6);
});

test('UI timings follow exact scroll windows and reverse cleanly', () => {
  const start = getUiTimings(0, 1440, 810);
  assert.equal(start.s1Opacity, 1);
  assert.equal(start.s2TitleOpacity, 0);
  assert.equal(start.activeDash, 0);
  assert.equal(start.plateOpacity, 0);

  const hold = getUiTimings(0.48, 1440, 810);
  assert.equal(hold.s1Opacity, 0);
  assert.equal(hold.s2TitleOpacity, 1);
  assert.equal(hold.activeDash, 1);
  assert.equal(hold.arrowsOpacity, 1);
  for (const op of hold.labelOpacities) assert.equal(op, 1);
  for (const sc of hold.labelLineScales) assert.equal(sc, 1);

  const pour = getUiTimings(0.73, 1440, 810);
  assert.equal(pour.s2TitleOpacity, 0);
  assert.equal(pour.arrowsOpacity, 0);
  for (const op of pour.labelOpacities) assert.equal(op, 0);

  const end = getUiTimings(0.98, 1440, 810);
  assert.equal(end.plateOpacity, 1);
  assert.equal(end.s3CopyOpacity, 1);
  assert.equal(end.dashOpacity, 0);
  for (const op of end.tagOpacities) assert.equal(op, 1);
});
