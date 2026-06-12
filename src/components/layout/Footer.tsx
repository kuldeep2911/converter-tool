import Link from "next/link";
import { getLiveTools } from "@/lib/tools/registry";
import { SITE_NAME } from "@/lib/site";
import { ManageCookiesButton } from "@/components/consent/ManageCookiesButton";

/**
 * Global footer present on every page. Links to all live tools (internal-link
 * equity for SEO) plus the policy/info pages and the "Manage cookies" control
 * that ad-network compliance requires.
 */
export function Footer() {
  const tools = getLiveTools();
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div>
          <Link href="/" className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
            {SITE_NAME}
          </Link>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            Free file converters that run entirely in your browser. Your files
            never leave your device.
          </p>
        </div>

        <nav aria-label="Tools">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Tools
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  href={tool.seo.canonicalPath}
                  className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  {tool.seo.h1}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal and information">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Company
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/about" className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                About
              </Link>
            </li>
            <li>
              <Link href="/contact" className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                Contact
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/cookie-policy" className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
                Cookie Policy
              </Link>
            </li>
            <li>
              <ManageCookiesButton className="text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100" />
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-zinc-200 px-4 py-4 text-center text-xs text-zinc-400 dark:border-zinc-800">
        © {year} {SITE_NAME}. All conversions happen locally in your browser.
      </div>
    </footer>
  );
}
