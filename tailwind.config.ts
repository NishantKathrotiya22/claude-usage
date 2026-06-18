import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--background))",
        card: "hsl(var(--card))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        foreground: "hsl(var(--foreground))",
        primary: "hsl(var(--primary))",
        opus: "hsl(266 85% 66%)",
        sonnet: "hsl(199 89% 56%)",
      },
    },
  },
  plugins: [],
};

export default config;
