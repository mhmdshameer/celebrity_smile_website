import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { WinterBanner, WINTER_BANNER_KEY } from "./WinterBanner";
import { renderWithProviders } from "@/test/renderWithProviders";
import { trackBookAppointment } from "@/utils/analytics";

vi.mock("@/utils/analytics", () => ({ trackBookAppointment: vi.fn() }));

const bannerHeight = () => document.documentElement.style.getPropertyValue("--winter-banner-h");

test("shows the winter welcome in English and reserves space for it", async () => {
  renderWithProviders(<WinterBanner />);
  expect(await screen.findByText(/Winter smiles start here/)).toBeInTheDocument();
  expect(bannerHeight()).not.toBe("0px");
});

test("shows the winter welcome in Arabic", async () => {
  renderWithProviders(<WinterBanner />, { language: "ar" });
  expect(await screen.findByText(/ابتسامة الشتاء تبدأ من هنا/)).toBeInTheDocument();
});

test("closing hides it, frees the space and remembers the choice", async () => {
  const { unmount } = renderWithProviders(<WinterBanner />);
  await userEvent.click(await screen.findByRole("button", { name: "Close" }));
  expect(screen.queryByText(/Winter smiles start here/)).toBeNull();
  expect(bannerHeight()).toBe("0px");
  expect(localStorage.getItem(WINTER_BANNER_KEY)).toBe("dismissed");
  unmount();

  localStorage.setItem(WINTER_BANNER_KEY, "dismissed");
  renderWithProviders(<WinterBanner />);
  await waitFor(() => expect(screen.queryByText("Loading...")).toBeNull());
  expect(screen.queryByText(/Winter smiles start here/)).toBeNull();
});

test("Book opens WhatsApp booking and records the click", async () => {
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  renderWithProviders(<WinterBanner />);
  await userEvent.click(await screen.findByRole("button", { name: "Book now" }));
  expect(open.mock.calls[0][0]).toContain("wa.me/966556005567");
  expect(trackBookAppointment).toHaveBeenCalledWith("winter_banner");
  open.mockRestore();
});
