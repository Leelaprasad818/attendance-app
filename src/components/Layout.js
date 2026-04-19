import { useLayoutEffect } from "react";
import Navbar from "./Navbar";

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

function Layout({ children }) {
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("dark", getInitialTheme() === "dark");
  }, []);

  return (
    <div className="min-h-screen bg-transparent">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="rounded-[2rem] border border-white/60 bg-white/70 p-4 shadow-soft backdrop-blur-xl transition-colors duration-300 dark:border-slate-800/70 dark:bg-slate-900/65 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}

export default Layout;
