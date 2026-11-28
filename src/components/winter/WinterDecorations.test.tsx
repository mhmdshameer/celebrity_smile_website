import { screen, waitFor } from "@testing-library/react";
import WinterDecorations from "./WinterDecorations";
import { renderWithProviders } from "@/test/renderWithProviders";
import { mockMatchMedia } from "@/test/setup";

vi.mock("@/utils/analytics", () => ({ trackBookAppointment: vi.fn() }));

// jsdom has no canvas drawing; the component must cope without a 2D context
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

const loaded = () => waitFor(() => expect(screen.queryByText("Loading...")).toBeNull());

test("shows falling snow and the welcome strip on public pages", async () => {
  renderWithProviders(<WinterDecorations />, { route: "/doctors" });
  await loaded();
  const snow = screen.getByTestId("winter-snow");
  expect(snow).toHaveAttribute("data-mode", "falling");
  expect(snow).toHaveStyle({ pointerEvents: "none" });
  expect(screen.getByText(/Winter smiles start here/)).toBeInTheDocument();
});

test.each(["/admin/doctors", "/signin"])("stays off on %s", async (route) => {
  renderWithProviders(<WinterDecorations />, { route });
  await loaded();
  expect(screen.queryByTestId("winter-snow")).toBeNull();
  expect(screen.queryByText(/Winter smiles start here/)).toBeNull();
});

test("snow stays still when the device asks for reduced motion", async () => {
  mockMatchMedia({ "(prefers-reduced-motion: reduce)": true });
  renderWithProviders(<WinterDecorations />);
  await loaded();
  expect(screen.getByTestId("winter-snow")).toHaveAttribute("data-mode", "still");
});
