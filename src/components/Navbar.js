import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../services/firebase";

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

function applyTheme(theme) {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.classList.toggle("dark", theme === "dark");
}

function Navbar() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    applyTheme(theme);
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setIsAdmin(false);
        setProfileData(null);
        return;
      }

      try {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);
        const nextProfileData = docSnap.exists() ? docSnap.data() : null;
        setProfileData(nextProfileData);
        setIsAdmin(Boolean(nextProfileData?.role === "admin"));
      } catch (error) {
        console.error("Failed to load navbar role", error);
        setIsAdmin(false);
        setProfileData(null);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/login");
  };

  const avatarLabel = useMemo(() => {
    const source = profileData?.name || profileData?.email || auth.currentUser?.email || "U";
    return source.charAt(0).toUpperCase();
  }, [profileData]);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 shadow-soft backdrop-blur-xl transition-colors duration-300 dark:border-slate-800/80 dark:bg-slate-950/75">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 text-lg font-semibold text-white shadow-lg shadow-blue-500/25">
            A
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Attendance App
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Modern attendance operations for students and admins
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <nav className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-1 dark:border-slate-800 dark:bg-slate-900/80">
            <Link
              to="/dashboard"
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Dashboard
            </Link>

            <Link
              to="/profile"
              className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              Profile
            </Link>

            {isAdmin && (
              <Link
                to="/admin"
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Admin
              </Link>
            )}
          </nav>

          <button
            type="button"
            onClick={() => setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"))}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <span className="text-base">{theme === "dark" ? "☀" : "☾"}</span>
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>

          <button
            onClick={handleLogout}
            className="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Logout
          </button>

          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-2 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-500 text-sm font-semibold text-white">
              {profileData?.imageURL ? (
                <img
                  src={profileData.imageURL}
                  alt="User avatar"
                  className="h-full w-full object-cover"
                />
              ) : (
                avatarLabel
              )}
            </div>
            <div className="hidden text-left sm:block">
              <p className="max-w-32 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {profileData?.name || "Attendance User"}
              </p>
              <p className="max-w-32 truncate text-xs text-slate-500 dark:text-slate-400">
                {profileData?.email || auth.currentUser?.email}
              </p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
