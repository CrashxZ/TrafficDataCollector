import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
    "./store/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#08131f",
        chrome: "#10243a",
        panel: "#102033",
        accent: "#2eaadc",
        warm: "#ffb84d",
        grid: "#1a344d"
      },
      boxShadow: {
        panel: "0 24px 80px rgba(4, 10, 18, 0.35)"
      },
      backgroundImage: {
        mesh:
          "radial-gradient(circle at top left, rgba(46,170,220,0.18), transparent 30%), radial-gradient(circle at top right, rgba(255,184,77,0.16), transparent 22%), linear-gradient(135deg, rgba(10,18,31,1), rgba(6,12,19,1))"
      }
    }
  },
  plugins: []
};

export default config;
