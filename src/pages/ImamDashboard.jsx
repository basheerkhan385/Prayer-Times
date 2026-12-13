import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { supabase } from "../lib/supabase";

import {
  LogOut,
  Eye,
  Save,
  LoaderCircle,
  Building2,
  Sunrise,
  Sun,
  CloudSun,
  Sunset,
  Moon,
  CheckCircle2,
} from "lucide-react";

function ImamDashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Dashboard tab tak show nahi hoga jab tak user verified Imam na ho
  const [authorized, setAuthorized] = useState(false);

  // Logout ke waqt auth listener ko redirect se rokne ke liye
  const loggingOut = useRef(false);

  const [mosque, setMosque] = useState(null);
  const [mosqueId, setMosqueId] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [timings, setTimings] = useState({
    fajr: "",
    dhuhr: "",
    asr: "",
    maghrib: "",
    isha: "",
  });

  const prayerList = [
    { name: "Fajr", key: "fajr", icon: Sunrise },
    { name: "Dhuhr", key: "dhuhr", icon: Sun },
    { name: "Asr", key: "asr", icon: CloudSun },
    { name: "Maghrib", key: "maghrib", icon: Sunset },
    { name: "Isha", key: "isha", icon: Moon },
  ];

  // Fetch Imam and Mosque data (login check yahin hota hai)
  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        // getUser() token ko Supabase server se verify karta hai
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        // Login nahi hai -> login page par bhejo
        // (authorized false rehta hai, is liye dashboard kabhi show nahi hoga)
        if (authError || !user) {
          navigate("/imam/login", { replace: true });
          return;
        }

        // Fetch Imam profile
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role, mosque_id")
          .eq("id", user.id)
          .single();

        if (
          profileError ||
          !profile ||
          profile.role !== "imam" ||
          !profile.mosque_id
        ) {
          throw new Error("Imam profile not found.");
        }

        if (!active) return;
        setMosqueId(profile.mosque_id);

        // Fetch Mosque
        const { data: mosqueData, error: mosqueError } = await supabase
          .from("mosques")
          .select("name, address")
          .eq("id", profile.mosque_id)
          .single();

        if (mosqueError) throw mosqueError;

        if (!active) return;
        setMosque(mosqueData);

        // Fetch Prayer Timings
        const { data: prayerData, error: prayerError } = await supabase
          .from("prayer_times")
          .select("fajr, dhuhr, asr, maghrib, isha")
          .eq("mosque_id", profile.mosque_id)
          .maybeSingle();

        if (prayerError) throw prayerError;

        if (!active) return;

        if (prayerData) {
          setTimings({
            fajr: prayerData.fajr.slice(0, 5),
            dhuhr: prayerData.dhuhr.slice(0, 5),
            asr: prayerData.asr.slice(0, 5),
            maghrib: prayerData.maghrib.slice(0, 5),
            isha: prayerData.isha.slice(0, 5),
          });
        }

        // Sab checks pass: ab dashboard dikha sakte hain
        setAuthorized(true);
      } catch (err) {
        console.error(err);
        if (active) setError(err.message || "Unable to load dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDashboard();

    // Session khatam ho jaye (logout dusre tab me, token expire) to login par bhejo
    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT" && !loggingOut.current) {
        setAuthorized(false);
        navigate("/imam/login", { replace: true });
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [navigate]);

  // Update input values
  const handleChange = (key, value) => {
    setTimings((previous) => ({
      ...previous,
      [key]: value,
    }));

    setMessage("");
    setError("");
  };

  // Save prayer timings
  const handleSave = async (e) => {
    e.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    try {
      if (!mosqueId) {
        throw new Error("Mosque information not found.");
      }

      const allFilled = Object.values(timings).every((time) => time !== "");

      if (!allFilled) {
        throw new Error("Please enter all five prayer timings.");
      }

      const { error: saveError } = await supabase.from("prayer_times").upsert(
        {
          mosque_id: mosqueId,
          ...timings,
        },
        {
          onConflict: "mosque_id",
        }
      );

      if (saveError) throw saveError;

      setMessage("Prayer timings saved successfully!");
    } catch (err) {
      console.error(err);
      setError(err.message || "Unable to save timings.");
    } finally {
      setSaving(false);
    }
  };

  // Logout
  const handleLogout = async () => {
    loggingOut.current = true;

    await supabase.auth.signOut();

    navigate("/", { replace: true });
  };

  // 1) Check chal raha hai
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f4]">
        <LoaderCircle className="animate-spin text-emerald-800" size={35} />
      </div>
    );
  }

  // 2) Login hai magar Imam profile nahi mili / koi error
  if (error && !mosque) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f4] px-5">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow">
          <p className="font-semibold text-red-600">{error}</p>

          <button
            onClick={handleLogout}
            className="mt-5 rounded-xl bg-emerald-800 px-5 py-3 text-white"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  // 3) Verified nahi hai (login page par redirect ho raha hai):
  //    dashboard ka koi hissa show nahi karna
  if (!authorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f4]">
        <LoaderCircle className="animate-spin text-emerald-800" size={35} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f4]">
      {/* Header */}

      <header className="bg-emerald-950 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5">
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">
              Imam Dashboard
            </h1>

            <p className="mt-1 text-xs text-emerald-200 sm:text-sm">
              Prayer Times Management
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        {/* Mosque Information */}

        <section className="mb-8 rounded-3xl bg-gradient-to-r from-emerald-800 to-emerald-600 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="mb-3 flex items-center gap-2 text-sm text-emerald-100">
                <Building2 size={18} />
                Your Mosque
              </div>

              <h2 className="text-2xl font-extrabold sm:text-3xl">
                {mosque?.name}
              </h2>

              <p className="mt-2 text-sm text-emerald-100">{mosque?.address}</p>
            </div>

            <Link
              to="/"
              className="flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-emerald-900 transition hover:bg-emerald-50"
            >
              <Eye size={18} />
              View Public Page
            </Link>
          </div>
        </section>

        {/* Timing Form */}

        <section className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-8">
            <p className="mb-2 text-sm font-bold text-emerald-700">
              MANAGE SCHEDULE
            </p>

            <h2 className="text-2xl font-extrabold text-gray-900">
              Prayer Timings
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Add or update your mosque's five daily prayer timings.
            </p>
          </div>

          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {prayerList.map((prayer) => {
                const Icon = prayer.icon;

                return (
                  <div
                    key={prayer.key}
                    className="rounded-2xl border border-gray-200 bg-gray-50 p-5 transition focus-within:border-emerald-600"
                  >
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                        <Icon size={23} />
                      </div>

                      <div>
                        <h3 className="font-bold text-gray-900">
                          {prayer.name}
                        </h3>

                        <p className="text-xs text-gray-500">Prayer Time</p>
                      </div>
                    </div>

                    <label
                      htmlFor={prayer.key}
                      className="mb-2 block text-sm font-medium text-gray-600"
                    >
                      Select Time
                    </label>

                    <input
                      id={prayer.key}
                      type="time"
                      required
                      value={timings[prayer.key]}
                      onChange={(e) =>
                        handleChange(prayer.key, e.target.value)
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-lg font-bold text-gray-800 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>
                );
              })}
            </div>

            {/* Success Message */}

            {message && (
              <div className="mt-6 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
                <CheckCircle2 size={19} />
                {message}
              </div>
            )}

            {/* Error Message */}

            {error && (
              <div className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Save Button */}

            <div className="mt-8 flex flex-col gap-4 border-t border-gray-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-gray-500">
                Changes will be saved to your mosque's database.
              </p>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center justify-center gap-2 rounded-xl bg-emerald-800 px-7 py-3.5 font-bold text-white transition hover:bg-emerald-900 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={19} />
                    Save Prayer Timings
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        <footer className="py-8 text-center text-xs text-gray-400">
          Prayer Times Management System
        </footer>
      </main>
    </div>
  );
}

export default ImamDashboard;