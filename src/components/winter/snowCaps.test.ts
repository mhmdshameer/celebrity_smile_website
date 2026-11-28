import { capFill, findSnowCapTargets, isBrandPink, visibleOpacity, CAP_GROW_MS } from "./snowCaps";

test("recognises the brand pink buttons and nothing else", () => {
  expect(isBrandPink("rgb(253, 61, 181)")).toBe(true);
  expect(isBrandPink("rgb(253, 63, 183)")).toBe(true);
  expect(isBrandPink("rgb(34, 197, 94)")).toBe(false); // WhatsApp green
  expect(isBrandPink("rgb(255, 255, 255)")).toBe(false);
  expect(isBrandPink("rgba(0, 0, 0, 0)")).toBe(false);
  expect(isBrandPink("rgba(253, 61, 181, 0.2)")).toBe(false); // faint tints are not buttons
});

test("finds pink buttons and links, skipping opted-out ones", () => {
  document.body.innerHTML = `
    <a id="book" style="background-color: rgb(253, 63, 183)">Book Appointment</a>
    <button id="more" style="background-color: rgb(253, 61, 181)">View All</button>
    <button id="strip" data-no-snowcap style="background-color: rgb(253, 61, 181)">Book now</button>
    <button id="plain" style="background-color: rgb(255, 255, 255)">Next</button>
    <div id="box" style="background-color: rgb(253, 61, 181)">Not a button</div>`;
  expect(findSnowCapTargets(document).map((el) => el.id)).toEqual(["book", "more"]);
});

test("snow builds up from nothing to a full cap, then stays full", () => {
  expect(capFill(1000, 1000)).toBe(0);
  const half = capFill(0, CAP_GROW_MS / 2);
  expect(half).toBeGreaterThan(0);
  expect(half).toBeLessThan(1);
  expect(capFill(0, CAP_GROW_MS)).toBe(1);
  expect(capFill(0, CAP_GROW_MS * 3)).toBe(1);
});

test("snow follows how visible a button really is, including faded-out parents", () => {
  document.body.innerHTML = `
    <div style="opacity: 0"><button id="hoverOnly">Call</button></div>
    <div style="opacity: 0.5"><button id="half" style="opacity: 0.5">Half</button></div>
    <button id="hidden" style="visibility: hidden">Hidden</button>
    <button id="shown">Shown</button>`;
  const el = (id: string) => document.getElementById(id)!;
  expect(visibleOpacity(el("hoverOnly"))).toBe(0);
  expect(visibleOpacity(el("half"))).toBeCloseTo(0.25);
  expect(visibleOpacity(el("hidden"))).toBe(0);
  expect(visibleOpacity(el("shown"))).toBe(1);
});
