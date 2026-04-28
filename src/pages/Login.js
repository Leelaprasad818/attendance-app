import { auth } from "../services/firebase";
import { useEffect, useLayoutEffect, useState } from "react";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { Link, useNavigate } from "react-router-dom";
import { db } from "../services/firebase";
import { doc, getDoc } from "firebase/firestore";

const heroSlides = [
  {
    eyebrow: "Attendance Intelligence",
    title: "Welcome to Attendance Management System",
    description:
      "Track classes, review trends, and keep every attendance record in one secure workspace.",
  },
  {
    eyebrow: "Student Profiles",
    title: "Give every user a clean digital profile",
    description:
      "Manage contact details, education info, and daily presence with a lightweight Firebase setup.",
  },
  {
    eyebrow: "Admin Control",
    title: "Built for smooth operations on the free tier",
    description:
      "Fast auth, role-based access, and a modern dashboard without adding heavy UI dependencies.",
  },
];

function getInitialTheme() {
  if (typeof window === "undefined") {
    return "light";
  }

  const savedTheme = window.localStorage.getItem("theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", getInitialTheme() === "dark");
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveSlide((currentSlide) => (currentSlide + 1) % heroSlides.length);
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage("");

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userSnapshot = await getDoc(doc(db, "users", userCredential.user.uid));

      if (!userSnapshot.exists()) {
        await signOut(auth);
        throw new Error("User profile not found. Please contact support.");
      }

      const userData = userSnapshot.data();

      if (userData.role === "student") {
        navigate("/student-dashboard", { replace: true });
        return;
      }

      if (userData.role === "staff") {
        navigate("/staff-dashboard", { replace: true });
        return;
      }

      await signOut(auth);
      throw new Error("Invalid user role. Please contact support.");
    } catch (error) {
      console.error(error);
      setErrorMessage(error.message || "Unable to sign in right now.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 transition-colors duration-300 dark:bg-slate-950">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-cyan-600 to-violet-700 px-6 py-10 text-white sm:px-10 lg:px-14 lg:py-14">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(255,255,255,0.22),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(255,255,255,0.14),transparent_24%)]" />
          <div className="relative flex h-full flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-lg font-semibold backdrop-blur">
                A
              </div>
              <div>
                <p className="text-sm font-medium text-white/75">Attendance App</p>
                <p className="text-lg font-semibold">SaaS-style student operations</p>
              </div>
            </div>

            <div className="py-14 lg:py-0">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-white/70">
                {heroSlides[activeSlide].eyebrow}
              </p>
              <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight sm:text-5xl">
                {heroSlides[activeSlide].title}
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-white/82 sm:text-lg">
                {heroSlides[activeSlide].description}
              </p>

              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  { label: "Roles", value: "Student + Admin" },
                  { label: "Attendance", value: "Live daily updates" },
                  { label: "Stack", value: "React + Firebase" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md"
                  >
                    <p className="text-xs uppercase tracking-[0.2em] text-white/60">{item.label}</p>
                    <p className="mt-2 text-sm font-semibold text-white">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {heroSlides.map((slide, index) => (
                <button
                  key={slide.eyebrow}
                  type="button"
                  onClick={() => setActiveSlide(index)}
                  className={`h-2.5 rounded-full transition-all ${
                    index === activeSlide ? "w-10 bg-white" : "w-2.5 bg-white/40"
                  }`}
                  aria-label={`Go to slide ${index + 1}`}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:px-14">
          <div className="w-full max-w-md rounded-[2rem] border border-white/70 bg-white/85 p-8 shadow-soft backdrop-blur-xl transition-colors duration-300 dark:border-slate-800 dark:bg-slate-900/85 sm:p-10">
            <div className="mb-8">
              <p className="text-sm font-medium uppercase tracking-[0.22em] text-blue-600 dark:text-cyan-400">
                Sign In
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-slate-900 dark:text-slate-100">
                Access your workspace
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                Review attendance, manage profiles, and keep your daily workflow moving.
              </p>
            </div>

            <div className="space-y-4">
              {errorMessage ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                  {errorMessage}
                </div>
              ) : null}

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="Enter email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 pr-20 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-sm font-medium text-blue-600 transition hover:bg-blue-50 dark:text-cyan-400 dark:hover:bg-slate-800"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                onClick={handleLogin}
                disabled={isLoggingIn}
                className="w-full rounded-2xl bg-slate-900 px-4 py-3.5 font-medium text-white transition hover:bg-slate-700 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
              >
                {isLoggingIn ? "Signing in..." : "Login"}
              </button>
            </div>

            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              Don’t have an account?{" "}
              <Link
                to="/signup"
                className="font-semibold text-blue-600 transition hover:text-blue-700 dark:text-cyan-400 dark:hover:text-cyan-300"
              >
                Create one now
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default Login;
