import type { Metadata } from "next";
import Script from "next/script";
import "./style.css";

const title = "CFWorth | Codeforces Profile Worth Calculator";
const description =
  "Enter a Codeforces handle to estimate your profile worth from ratings, solves and contests. Compare two coders, download a card or browse the top 50.";

const images = [
  {
    url: "/cfworth-summit.png",
    width: 1200,
    height: 630,
    type: "image/png",
    alt: "CFWorth — How much is your Codeforces worth? A mountain peak beside the headline.",
  },
];

export const metadata: Metadata = {
  metadataBase: new URL("https://cf-worth-eight.vercel.app"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "CFWorth",
    images,
    url: "/",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description, images },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        {process.env.VERCEL_ENV === "production" && (
          <Script
            src="/_vercel/insights/script.js"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
