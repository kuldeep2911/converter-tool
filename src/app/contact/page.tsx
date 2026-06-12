import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with ConverterHub — questions, bug reports, privacy enquiries, or suggestions for new browser-based conversion tools.",
  alternates: { canonical: "/contact" },
};

const CONTACT_EMAIL = "hello@converterhub.app";

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
      <article className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
          Contact {SITE_NAME}
        </h1>

        <p>
          We&apos;d love to hear from you. Whether you found a bug, have a
          question about privacy, want to report a problem with a conversion, or
          have an idea for a new tool, the best way to reach us is by email.
        </p>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Email</h2>
          <p>
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium underline">
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="text-sm text-zinc-500">
            We read every message and aim to reply within a few business days.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Reporting a tool problem</h2>
          <p>
            If a conversion didn&apos;t work as expected, it helps to tell us the
            tool you used, your browser and operating system, and what happened.
            Please do <strong>not</strong> send us the file itself — remember, your
            files are processed locally and we have no way to receive them, nor do
            we want to. A short description of the file type and size is plenty.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Privacy enquiries</h2>
          <p>
            For questions about data and cookies, see our{" "}
            <Link href="/privacy" className="underline">Privacy Policy</Link> and{" "}
            <Link href="/cookie-policy" className="underline">Cookie Policy</Link>, or
            email us at the address above.
          </p>
        </section>
      </article>
    </main>
  );
}
