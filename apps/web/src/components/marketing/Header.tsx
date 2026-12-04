"use client";

import { appHref, blogHref, siteHref } from "@/lib/hosts";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: siteHref("/#pacientes"), match: "#pacientes", label: "Sou Paciente" },
  { href: siteHref("/#profissionais"), match: "#profissionais", label: "Sou Profissional" },
  { href: siteHref("/#empresas"), match: "#empresas", label: "Empresas (NR-1)" },
  { href: blogHref("/"), match: "/blog", label: "Blog" },
  { href: siteHref("/faq"), match: "/faq", label: "FAQ" },
];

function isActive(pathname: string, match: string, onBlogHost: boolean) {
  if (match === "/blog" && onBlogHost) return true;
  if (match.startsWith("#")) return false;
  return pathname === match || pathname.startsWith(`${match}/`);
}

export function Header() {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [onBlogHost, setOnBlogHost] = useState(false);
  useEffect(() => setOnBlogHost(window.location.hostname.startsWith("blog.")), []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled || open
          ? "bg-white/90 backdrop-blur-md border-b border-calm-200 shadow-[0_1px_0_rgb(0_0_0/0.02)]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-[72px]">
          <Link href={siteHref("/")} className="flex shrink-0 items-center" aria-label="KHOROS — página inicial">
            <Image
              src="/brand/logo-horizontal-green.png"
              alt="KHOROS tecnologia"
              width={1465}
              height={400}
              priority
              className="h-9 sm:h-10 w-auto max-w-none object-contain"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5" aria-label="Principal">
            {NAV.map((item) => {
              const active = isActive(pathname, item.match, onBlogHost);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative px-3 py-2 rounded-full whitespace-nowrap text-sm font-medium transition-colors ${
                    active
                      ? "text-brand-800 bg-brand-50"
                      : "text-calm-600 hover:text-brand-800 hover:bg-brand-50/70"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link href={appHref("/entrar")} className="btn-primary !px-3.5 sm:!px-4 !py-2 !text-[13px] sm:!text-sm whitespace-nowrap">
              Entrar no sistema
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="menu-mobile"
              aria-label={open ? "Fechar menu" : "Abrir menu"}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-full text-calm-800 hover:bg-brand-50"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
              </svg>
            </button>
          </div>
        </div>

        {open && (
          <nav id="menu-mobile" className="lg:hidden pb-4 animate-rise-in" aria-label="Menu">
            <ul className="flex flex-col gap-1">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block rounded-xl px-4 py-3 text-base font-medium ${
                      isActive(pathname, item.match, onBlogHost) ? "bg-brand-50 text-brand-800" : "text-calm-700 hover:bg-calm-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </header>
  );
}
