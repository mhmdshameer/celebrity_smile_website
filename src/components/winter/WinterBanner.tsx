import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { trackBookAppointment } from "@/utils/analytics";

export const WINTER_BANNER_KEY = "winter_banner_2026";
const BANNER_HEIGHT = "36px";

const readDismissed = () => {
  try {
    return localStorage.getItem(WINTER_BANNER_KEY) === "dismissed";
  } catch {
    return false;
  }
};

/** Slim seasonal strip above the fixed menu. The menu reads --winter-banner-h to move down while it shows. */
export const WinterBanner = () => {
  const { t, language } = useLanguage();
  const [dismissed, setDismissed] = useState(readDismissed);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--winter-banner-h", dismissed ? "0px" : BANNER_HEIGHT);
    return () => {
      root.style.setProperty("--winter-banner-h", "0px");
    };
  }, [dismissed]);

  if (dismissed) return null;

  const handleClose = () => {
    try {
      localStorage.setItem(WINTER_BANNER_KEY, "dismissed");
    } catch {
      // Storage can be blocked; the strip still closes for this visit
    }
    setDismissed(true);
  };

  const handleBook = () => {
    trackBookAppointment("winter_banner");
    const message =
      language === "ar" ? "مرحباً! أود حجز موعد." : "Hello! I would like to book an appointment.";
    window.open(`https://wa.me/966556005567?text=${encodeURIComponent(message)}`, "_blank");
  };

  return (
    <div
      className="fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-3 bg-gradient-to-r from-sky-100 via-white to-pink-100 px-10 text-sm font-medium text-[#8a1c5c] shadow-sm dark:from-slate-800 dark:via-slate-900 dark:to-[#3b1430] dark:text-pink-100"
      style={{ height: BANNER_HEIGHT }}
    >
      <span aria-hidden>❄</span>
      <span className="truncate">{t("winterBannerText")}</span>
      <button
        type="button"
        onClick={handleBook}
        data-no-snowcap
        className="shrink-0 rounded-full bg-[#FD3DB5] px-3 py-0.5 text-xs font-semibold text-white transition-colors hover:bg-[#e02a9e]"
      >
        {t("winterBannerBook")}
      </button>
      <button
        type="button"
        onClick={handleClose}
        aria-label={t("winterBannerClose")}
        className="absolute end-3 grid h-6 w-6 place-items-center rounded-full opacity-70 transition-opacity hover:opacity-100"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
