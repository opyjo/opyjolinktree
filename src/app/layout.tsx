import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/context/AuthContext";
import { appLinks, PROFILE } from "@/data/links";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const appCount = appLinks.length;

export const metadata: Metadata = {
  title: `${PROFILE.title} — All ${appCount} Vercel Applications`,
  description: `The single source of truth for all ${appCount} live Vercel-hosted applications, developer tools, AI platforms, and client sites built by ${PROFILE.name} (${PROFILE.handle}).`,
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_BASE_URL || "https://opyjolinktree.vercel.app"
  ),
  openGraph: {
    title: `${PROFILE.title} — All ${appCount} Vercel Applications`,
    description: `Browse every live Vercel deployment, repository, and product shipped by ${PROFILE.name}.`,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${PROFILE.title} — All ${appCount} Vercel Applications`,
    description: `Browse every live Vercel deployment, repository, and product shipped by ${PROFILE.name}.`,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0f1012" },
  ],
};

const themeScript = `
(function() {
  try {
    var stored = localStorage.getItem('opyjo-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (stored === 'dark' || (!stored && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body
        className={`${fraunces.variable} ${jakarta.variable} ${jetbrains.variable} font-body antialiased`}
      >
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
