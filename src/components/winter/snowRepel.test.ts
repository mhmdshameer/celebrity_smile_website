import { repelForce, REPEL_RADIUS } from "./snowRepel";

test("flakes near the mouse are pushed directly away from it", () => {
  const right = repelForce(110, 100, 100, 100);
  expect(right.ax).toBeGreaterThan(0);
  expect(right.ay).toBeCloseTo(0);
  const above = repelForce(100, 80, 100, 100);
  expect(above.ay).toBeLessThan(0);
});

test("the push is stronger closer in and gone beyond the radius", () => {
  const near = repelForce(110, 100, 100, 100).ax;
  const far = repelForce(180, 100, 100, 100).ax;
  expect(near).toBeGreaterThan(far);
  expect(repelForce(100 + REPEL_RADIUS + 1, 100, 100, 100)).toEqual({ ax: 0, ay: 0 });
});
