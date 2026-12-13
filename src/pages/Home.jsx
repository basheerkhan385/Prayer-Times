import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { Link } from "react-router-dom";

import {
  LogIn,
  MapPin,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  Moon,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  Check,
} from "lucide-react";

// Apni logo image ka path yahan likhein (file public/ folder me rakhein)
// Example: public/logo.png  ->  "/logo.png"
const LOGO_SRC = "public/logo.png";

const PRAYERS = [
  { name: "Fajr", key: "fajr", icon: Sunrise, description: "Dawn prayer" },
  { name: "Dhuhr", key: "dhuhr", icon: Sun, description: "Noon prayer" },
  { name: "Asr", key: "asr", icon: CloudSun, description: "Afternoon prayer" },
  { name: "Maghrib", key: "maghrib", icon: Sunset, description: "Sunset prayer" },
  { name: "Isha", key: "isha", icon: Moon, description: "Night prayer" },
];

// "05:30:00" -> Date (today's date, that time)
const toDate = (base, time) => {
  const [h, m, s = 0] = time.split(":").map(Number);
  const d = new Date(base);
  d.setHours(h, m, s, 0);
  return d;
};

// Date -> { time: "05:30", period: "AM" }
const formatParts = (date) => {
  const parts = date
    .toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .split(" ");
  return { time: parts[0], period: (parts[1] || "").toUpperCase() };
};

const pad = (n) => String(n).padStart(2, "0");

function Home() {
  const [mosque, setMosque] = useState(null);
  const [prayerTimes, setPrayerTimes] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [now, setNow] = useState(new Date());

  // Fetch data from Supabase
  const fetchPrayerTimes = async () => {
    try {
      setLoading(true);
      setError("");

      const { data, error } = await supabase.from("prayer_times").select(`
          fajr,
          dhuhr,
          asr,
          maghrib,
          isha,
          updated_at,
          mosques (
            name,
            address
          )
        `);

      if (error) throw error;

      if (!data || data.length === 0) {
        throw new Error("Prayer timings have not been added yet.");
      }

      const record = data[0];

      setMosque(record.mosques);
      setPrayerTimes(record);
    } catch (err) {
      console.error("Prayer Times Error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrayerTimes();

    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  /* ---------- Loading ---------- */
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#f2f4f0] px-6 text-center">
        <LoaderCircle className="animate-spin text-[#12403a]" size={36} />
        <p className="text-base font-semibold text-[#12403a]">
          Loading prayer times…
        </p>
      </div>
    );
  }

  /* ---------- Error ---------- */
  if (error || !prayerTimes || !mosque) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f2f4f0] px-5">
        <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-sm ring-1 ring-black/5">
          <AlertCircle className="mx-auto mb-3 text-red-500" size={38} />
          <h2 className="text-lg font-bold text-gray-900">
            Couldn't load prayer times
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            {error || "Masjid information is not available."}
          </p>
          <button
            onClick={fetchPrayerTimes}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#12403a] px-5 py-3.5 font-semibold text-white active:scale-[0.98] hover:bg-[#0e332e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12403a]"
          >
            <RefreshCw size={18} />
            Try again
          </button>
        </div>
      </div>
    );
  }

  /* ---------- Prayer calculations ---------- */
  const schedule = PRAYERS.map((p) => ({
    ...p,
    date: toDate(now, prayerTimes[p.key]),
  }));

  // Next prayer: first one still ahead, otherwise Fajr tomorrow
  let next = schedule.find((p) => p.date > now);
  if (!next) {
    const d = new Date(schedule[0].date);
    d.setDate(d.getDate() + 1);
    next = { ...schedule[0], date: d };
  }

  // Previous prayer: last one already passed, otherwise Isha yesterday
  const passed = schedule.filter((p) => p.date <= now);
  let prev;
  if (passed.length) {
    prev = passed[passed.length - 1];
  } else {
    const d = new Date(schedule[schedule.length - 1].date);
    d.setDate(d.getDate() - 1);
    prev = { ...schedule[schedule.length - 1], date: d };
  }

  const diff = Math.max(0, next.date - now);
  const hh = Math.floor(diff / 3600000);
  const mm = Math.floor((diff % 3600000) / 60000);
  const ss = Math.floor((diff % 60000) / 1000);

  const progress = Math.min(
    100,
    Math.max(0, ((now - prev.date) / (next.date - prev.date)) * 100)
  );

  const isTomorrow = next.date.toDateString() !== now.toDateString();
  const NextIcon = next.icon;
  const nextParts = formatParts(next.date);

  const formattedDate = now.toLocaleDateString("en-PK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const formattedClock = now.toLocaleTimeString("en-PK", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const updatedLabel = prayerTimes.updated_at
    ? new Date(prayerTimes.updated_at).toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[#f2f4f0] text-gray-900">
      <div className="mx-auto max-w-5xl px-4 pb-10 pt-5 sm:px-6 sm:pt-8 lg:px-8">
        {/* Header */}
        <header className="mb-5 sm:mb-7">
          {/* Top bar: logo + Imam login */}
          <div className="mb-5 flex items-center justify-between gap-3 sm:mb-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src={LOGO_SRC}
                alt="Logo"
                className="h-10 w-10 shrink-0 rounded-xl object-contain sm:h-12 sm:w-12"
              />
              <span className="truncate text-base font-bold text-[#12403a] sm:text-lg">
                Prayer Times
              </span>
            </div>

            <Link
              to="/imam/login"
              className="flex shrink-0 items-center gap-2 rounded-full bg-[#12403a] px-4 py-2.5 text-sm font-semibold text-white shadow-sm active:scale-95 hover:bg-[#0e332e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12403a]"
            >
              <LogIn size={17} />
              Imam Login
            </Link>
          </div>

          {/* Mosque info + refresh */}
          <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#12403a]">
              Assalam o Alaikum
            </p>
            <h1 className="mt-0.5 text-2xl font-extrabold leading-tight tracking-tight text-gray-900 sm:text-3xl lg:text-4xl">
              {mosque.name}
            </h1>
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-gray-600">
              <MapPin size={16} className="mt-0.5 shrink-0 text-[#12403a]" />
              <span className="break-words">
                {mosque.address || "Address not available"}
              </span>
            </p>
          </div>

          <button
            onClick={fetchPrayerTimes}
            aria-label="Refresh prayer times"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#12403a] shadow-sm ring-1 ring-black/5 active:scale-95 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12403a]"
          >
            <RefreshCw size={18} />
          </button>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr] lg:items-start lg:gap-8">
          {/* Next prayer card */}
          <section
            aria-label="Next prayer"
            className="relative overflow-hidden rounded-[28px] bg-[#12403a] p-5 text-white shadow-lg sm:p-8 lg:sticky lg:top-8"
          >
            <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full border border-white/10" />

            <div className="relative">
              <div className="flex items-center justify-between gap-3 text-sm text-emerald-100/90">
                <span>{formattedDate}</span>
                <span className="font-semibold tabular-nums text-white">
                  {formattedClock}
                </span>
              </div>

              <div className="mt-6 flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 sm:h-16 sm:w-16">
                  <NextIcon size={30} className="text-[#e6c36b]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-emerald-100/90">
                    {isTomorrow ? "Next prayer · tomorrow" : "Next prayer"}
                  </p>
                  <p className="text-3xl font-extrabold leading-tight sm:text-4xl">
                    {next.name}
                  </p>
                </div>
                <div className="ml-auto text-right">
                  <p className="text-2xl font-bold tabular-nums sm:text-3xl">
                    {nextParts.time}
                  </p>
                  <p className="text-xs font-semibold text-[#e6c36b]">
                    {nextParts.period}
                  </p>
                </div>
              </div>

              {/* Countdown */}
              <p className="mt-7 text-sm text-emerald-100/90">Starts in</p>
              <div
                className="mt-2 grid grid-cols-3 gap-2 sm:gap-3"
                role="timer"
                aria-live="off"
              >
                {[
                  { v: pad(hh), l: "hours" },
                  { v: pad(mm), l: "minutes" },
                  { v: pad(ss), l: "seconds" },
                ].map((u) => (
                  <div
                    key={u.l}
                    className="rounded-2xl bg-white/10 px-2 py-3 text-center sm:py-4"
                  >
                    <div className="text-3xl font-extrabold tabular-nums sm:text-4xl">
                      {u.v}
                    </div>
                    <div className="mt-0.5 text-[11px] text-emerald-100/80 sm:text-xs">
                      {u.l}
                    </div>
                  </div>
                ))}
              </div>

              {/* Progress between previous and next prayer */}
              <div className="mt-6">
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-white/15"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress)}
                  aria-label={`Time elapsed since ${prev.name}`}
                >
                  <div
                    className="h-full rounded-full bg-[#e6c36b] transition-[width] duration-1000 ease-linear"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-emerald-100/80">
                  <span>{prev.name}</span>
                  <span>{next.name}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Today's schedule */}
          <section aria-label="Today's prayer times">
            <h2 className="mb-3 px-1 text-lg font-bold text-gray-900 sm:text-xl">
              Today's prayer times
            </h2>

            <ul className="space-y-2.5">
              {schedule.map((prayer) => {
                const Icon = prayer.icon;
                const isNext = !isTomorrow && prayer.name === next.name;
                const isPassed = prayer.date <= now;
                const parts = formatParts(prayer.date);

                return (
                  <li
                    key={prayer.key}
                    className={`flex items-center gap-3.5 rounded-2xl p-3.5 sm:gap-4 sm:p-4 ${
                      isNext
                        ? "bg-[#12403a] text-white shadow-md"
                        : "bg-white shadow-sm ring-1 ring-black/5"
                    } ${isPassed && !isNext ? "opacity-60" : ""}`}
                    aria-current={isNext ? "true" : undefined}
                  >
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        isNext
                          ? "bg-white/10 text-[#e6c36b]"
                          : "bg-[#e7efe9] text-[#12403a]"
                      }`}
                    >
                      <Icon size={24} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-base font-bold sm:text-lg">
                          {prayer.name}
                        </p>
                        {isNext && (
                          <span className="rounded-full bg-[#e6c36b] px-2 py-0.5 text-[11px] font-bold text-[#12403a]">
                            Next
                          </span>
                        )}
                        {isPassed && !isNext && (
                          <Check
                            size={15}
                            className="text-gray-500"
                            aria-label="Passed"
                          />
                        )}
                      </div>
                      <p
                        className={`text-xs sm:text-sm ${
                          isNext ? "text-emerald-100/90" : "text-gray-500"
                        }`}
                      >
                        {prayer.description}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold tabular-nums sm:text-2xl">
                        {parts.time}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          isNext ? "text-[#e6c36b]" : "text-gray-500"
                        }`}
                      >
                        {parts.period}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            {updatedLabel && (
              <p className="mt-4 px-1 text-xs text-gray-500">
                Timings last updated on {updatedLabel}
              </p>
            )}
          </section>
        </div>

        <footer className="mt-10 border-t border-gray-200 pt-5 text-center text-xs text-gray-500">
          May Allah accept our prayers. Ameen 🤲
          <br />© {now.getFullYear()} Prayer Times Management System
        </footer>
      </div>
    </div>
  );
}

export default Home;