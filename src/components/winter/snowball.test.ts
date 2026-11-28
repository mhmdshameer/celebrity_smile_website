import { makeCap, pushCap, stepCap, takeAllSnow, type Drop } from "./snowball";

const rect = { left: 100, top: 300, width: 200, height: 44 };

test("sliding right across a snowy button gathers snow into a ball ahead of the pointer", () => {
  const cap = makeCap(0, true);
  for (let x = 10; x <= 120; x += 10) pushCap(cap, rect, x - 10, x, 1000);
  expect(cap.ball).not.toBeNull();
  expect(cap.ball!.x).toBeGreaterThan(120);
  expect(cap.ball!.mass).toBeGreaterThan(5);
  expect(cap.levels.slice(2, 13).every((l) => l === 0)).toBe(true); // swept path is clear
  expect(cap.levels[23]).toBe(1); // the far end hasn't been touched
});

test("a fast swipe that skips points still sweeps everything in between", () => {
  const cap = makeCap(0, true);
  pushCap(cap, rect, 20, 25, 1000);
  pushCap(cap, rect, 25, 150, 1001);
  expect(cap.levels.slice(3, 18).every((l) => l === 0)).toBe(true);
});

test("an empty button gives no ball", () => {
  const cap = makeCap(0);
  pushCap(cap, rect, 10, 60, 1000);
  expect(cap.ball).toBeNull();
});

test("moving the other way from the wrong side doesn't make the ball jump to the pointer", () => {
  const cap = makeCap(0, true);
  for (let x = 10; x <= 100; x += 10) pushCap(cap, rect, x - 10, x, 1000);
  const ballX = cap.ball!.x;
  pushCap(cap, rect, 40, 30, 1001); // pointer behind the ball moving left, away from it
  expect(cap.ball!.x).toBe(ballX);
});

test("a ball that keeps rolling past the end tips off as a falling drop", () => {
  const cap = makeCap(0, true);
  for (let x = 10; x <= 200; x += 10) pushCap(cap, rect, x - 10, x, 1000);
  const drops: Drop[] = [];
  for (let i = 0; i < 20 && cap.ball; i++) stepCap(cap, rect, 16, 1100 + i * 16, drops);
  expect(cap.ball).toBeNull();
  expect(drops).toHaveLength(1);
  expect(drops[0].vx).toBeGreaterThan(0);
  expect(drops[0].mass).toBeGreaterThan(10);
});

test("a ball let go mid-button slows to a stop and stays there", () => {
  const cap = makeCap(0, true);
  for (let x = 10; x <= 60; x += 10) pushCap(cap, rect, x - 10, x, 1000);
  const drops: Drop[] = [];
  for (let i = 0; i < 200; i++) stepCap(cap, rect, 16, 1100 + i * 16, drops);
  expect(cap.ball).not.toBeNull();
  expect(cap.ball!.vx).toBe(0);
  expect(drops).toHaveLength(0);
});

test("swept snow grows back after a short pause; tapping takes everything", () => {
  const cap = makeCap(0, true);
  for (let x = 10; x <= 60; x += 10) pushCap(cap, rect, x - 10, x, 1000);
  stepCap(cap, rect, 3000, 1500, []); // too soon: still bare
  expect(cap.levels[3]).toBe(0);
  stepCap(cap, rect, 3000, 5000, []);
  expect(cap.levels[3]).toBeCloseTo(0.5);

  expect(takeAllSnow(cap, 6000)).toBeGreaterThan(20);
  expect(cap.ball).toBeNull();
  expect(cap.levels.every((l) => l === 0)).toBe(true);
});
