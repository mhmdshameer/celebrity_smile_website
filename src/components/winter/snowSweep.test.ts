import { ballRadius, columnAt, COLUMNS, easeOut, growLevels, sweepColumns } from "./snowSweep";

test("snow builds back up evenly at each point and stops when full", () => {
  const levels = [0, 0.5, 0.99];
  growLevels(levels, 3000);
  expect(levels[0]).toBeCloseTo(0.5);
  expect(levels[1]).toBe(1);
  expect(levels[2]).toBe(1);
});

test("finds which point along the button top a position is over", () => {
  expect(columnAt(-5, 100)).toBe(0);
  expect(columnAt(100, 100)).toBe(COLUMNS - 1);
  expect(columnAt(50, 100)).toBe(12);
});

test("sweeping scoops up every point between two positions, in either direction", () => {
  const levels = [1, 1, 1, 1, 1];
  expect(sweepColumns(levels, 1, 3)).toBe(3);
  expect(levels).toEqual([1, 0, 0, 0, 1]);

  const reverse = [1, 1, 1, 1, 1];
  expect(sweepColumns(reverse, 3, 1)).toBe(3);
  expect(reverse).toEqual([1, 0, 0, 0, 1]);

  expect(sweepColumns(levels, 1, 3)).toBe(0); // nothing left to collect
});

test("the ball grows with the snow it collects, up to a limit", () => {
  expect(ballRadius(0, 20)).toBe(2.5);
  expect(ballRadius(4, 20)).toBeCloseTo(6.9);
  expect(ballRadius(1000, 20)).toBe(20);
});

test("snow height eases in as it builds", () => {
  expect(easeOut(0)).toBe(0);
  expect(easeOut(0.5)).toBe(0.75);
  expect(easeOut(1)).toBe(1);
  expect(easeOut(2)).toBe(1);
});
