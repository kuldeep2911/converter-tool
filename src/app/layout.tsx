import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { CONSENT_DEFAULT_SNIPPET } from "@/lib/consent/consent";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ConsentBanner } from "@/components/consent/ConsentBanner";
import { AdNetworkScript } from "@/lib/ads/provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Resolves all relative URLs (canonical, OpenGraph) to absolute production URLs.
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Free Browser-Based File Converters`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_TAGLINE,
  applicationName: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    type: "website",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The per-request CSP nonce set by middleware. Used to authorize the inline
  // Consent Mode default script under the strict script-src policy.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Google Consent Mode default (denied) — must run before any ad/
            analytics script. Authorized by the CSP nonce. */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: CONSENT_DEFAULT_SNIPPET }}
        />
        <Header />
        <div className="flex flex-1 flex-col">{children}</div>
        <Footer />
        <ConsentBanner />
        {/* AdSense loader — self-gated on production + publisher id + consent. */}
        <AdNetworkScript nonce={nonce} />
      </body>
    </html>
  );
}
