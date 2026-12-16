import { useEffect, useState } from "react";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import "../styles/globals.css";

const sans = Inter_Tight({ subsets: ["latin", "latin-ext"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export default function MyApp({ Component, pageProps }) {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setTheme(savedTheme || (prefersDark ? "dark" : "light"));
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.classList.add(sans.variable, mono.variable);
  }, []);

  return (
    <div className={`${sans.variable} ${mono.variable}`}>
      <Component
        {...pageProps}
        isDarkMode={theme === "dark"}
        toggleDarkMode={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
      />
    </div>
  );
}
