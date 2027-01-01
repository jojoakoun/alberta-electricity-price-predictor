import { ShieldCheck, ArrowUpRight, BookOpen, House, Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router";
import { copy } from "../copy";
import { getLanguage, setLanguage } from "../i18n/language";
import { applyTheme, readTheme, saveTheme } from "./theme-preference";

const PORTFOLIO_URL = "https://joelakoun.pages.dev/";
const navigation = [
  { to: "/", label: () => copy.navigation.now, Icon: House },


  {
    to: "/reliability",
    label: () => getLanguage() === "fr" ? "Fiabilité" : "Reliability",
    Icon: ShieldCheck,
  },
{ to: "/learn", label: () => copy.navigation.learn, Icon: BookOpen },
];

function LanguageSelector() {
  return (
    <div className="ww-language" role="group" aria-label={copy.language.selector}>
      {["en", "fr"].map((language) => (
        <button key={language} type="button"
          aria-label={language === "en" ? copy.language.english : copy.language.french}
          aria-pressed={getLanguage() === language}
          onClick={() => setLanguage(language)}>{language.toUpperCase()}</button>
      ))}
    </div>
  );
}

function PortfolioLink() {
  return <a className="ww-portfolio" href={PORTFOLIO_URL}>{copy.design.portfolio}<ArrowUpRight size={15} aria-hidden="true" /></a>;
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState(readTheme);
  const { pathname } = useLocation();

  useEffect(() => applyTheme(theme), [theme]);
  useEffect(() => setMenuOpen(false), [pathname]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    saveTheme(next);
    setTheme(next);
  }

  return (
    <div className="ww-shell">
      <a href="#main-content" className="ww-skip">{copy.design.skip}</a>
      <header className="ww-header">
        <div className="ww-header-inner">
          <NavLink to="/" className="ww-brand" aria-label={copy.brand.name}>
            <img alt="" src="/wattwise-mark.svg" width="38" height="38" />
            <span>WattWise<span className="ww-brand-dot">.</span></span>
          </NavLink>
          <nav id="ww-navigation" className={"ww-nav" + (menuOpen ? " is-open" : "")}
            aria-label={copy.language.mainNavigation}>
            {navigation.map(({ to, Icon, label }) => (
              <NavLink key={to} end={to === "/"} to={to}
                onClick={() => setMenuOpen(false)}>
                <Icon size={17} aria-hidden="true" />{label()}
              </NavLink>
            ))}
          </nav>
          <div className="ww-header-actions">
            <button className="ww-icon-button" type="button" onClick={toggleTheme}
              aria-label={theme === "dark" ? copy.design.lightTheme : copy.design.darkTheme}>
              {theme === "dark" ? <Sun size={19} aria-hidden="true" /> : <Moon size={19} aria-hidden="true" />}
            </button>
            <LanguageSelector />
            <button className="ww-icon-button ww-menu-button" type="button" aria-controls="ww-navigation"
              aria-label={menuOpen ? copy.language.closeMenu : copy.language.openMenu}
              aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
              {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" className="ww-main" tabIndex={-1}>
        {/* Remount only the page while keeping navigation and preferences persistent. */}
        <div className="ww-page-entry" key={pathname}><Outlet /></div>
      </main>
      <footer className="ww-footer">
        <div className="ww-footer-inner">
          <div><strong>WattWise.</strong><p>{copy.design.footerDescription}</p></div>
          <div className="ww-footer-links">
            <NavLink to="/learn">{copy.design.helpLink}</NavLink>
            <a href="https://www.aeso.ca/">{copy.design.source}</a>

<NavLink to="/reliability?view=technical">
              {getLanguage() === "fr"
                ? "Rapport technique"
                : "Technical report"}
            </NavLink>
            <PortfolioLink />
          </div>
        </div>
      </footer>
    </div>
  );
}
