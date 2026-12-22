import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { manifest } from '../content/manifest';
import { useMotionPreferences } from '../components/motion/MotionPreferences';
import { StartupIndicator } from '../components/motion/StartupIndicator';
import { Reveal } from '../components/motion/Reveal';
import { OverlayScrollbar } from '../components/scrollbar/OverlayScrollbar';
import { StackIcon } from '../components/icons/StackIcon';

const NAVIGATION = [
  { label: 'Projects', href: '/#projects' },
  { label: 'Approach', href: '/#approach' },
  { label: 'Contact', href: '/#contact' },
] as const;

const MOBILE_QUERY = '(max-width: 767px)';

function subscribeToMobile(onChange: () => void) {
  const query = window.matchMedia(MOBILE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

const readMobile = () => window.matchMedia(MOBILE_QUERY).matches;
const readServerMobile = () => false;

const subscribeToHydration = () => () => {};
const readHydrated = () => true;
const readServerHydrated = () => false;

function MotionControl() {
  const { hydrated, reduced, paused, setPaused } = useMotionPreferences();
  if (!hydrated) return null;

  const checked = !reduced && !paused;

  // CP7 T4 final refinement: the footer motion block is one of the contact
  // reveal waves, so its flex-child wrapper lives in SiteLayout (with the
  // data-reveal-item) and this component renders only the control content.
  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Animation toggle"
        disabled={reduced}
        className="motion-switch"
        onClick={() => setPaused(!paused)}
      >
        <span className="motion-switch-track" aria-hidden="true">
          <span className="motion-switch-thumb" />
          {/* 9b-smooth: two fixed word nodes crossfade — On stays at the left
              edge, Off at the right, so the settled layout matches the
              original single-word switch exactly. */}
          <span className="motion-switch-word motion-switch-word--on">On</span>
          <span className="motion-switch-word motion-switch-word--off">Off</span>
        </span>
      </button>
      <p className="motion-caption">Animation Toggle</p>
    </>
  );
}

function focusDestination(href: string) {
  const hash = href.split('#')[1];
  if (!hash) return;
  requestAnimationFrame(() => {
    document.getElementById(hash)?.focus({ preventScroll: true });
  });
}

/** Native anchor on the home page (hash scroll, scrollspy); router link elsewhere so leaving a project page never reloads. */
function InternalLink({ href, ...props }: ComponentProps<'a'>) {
  return <Link to={href ?? '/'} {...props} />;
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const hydrated = useSyncExternalStore(subscribeToHydration, readHydrated, readServerHydrated);
  const mobile = useSyncExternalStore(subscribeToMobile, readMobile, readServerMobile);
  const [open, setOpen] = useState(false);
  const [navAnimated, setNavAnimated] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const Anchor = pathname === '/' ? 'a' : InternalLink;
  const [activeSection, setActiveSection] = useState('');

  // Scrollspy: the nav link of the section crossing the 40–45% viewport band
  // gets aria-current="location". Re-run per route; only the home page has
  // the sections, so other routes show none (derived below, not set here).
  useEffect(() => {
    const ids = NAVIGATION.map((item) => item.href.split('#')[1]!);
    const sections = ids.flatMap((id) => document.getElementById(id) ?? []);
    if (sections.length === 0) return;
    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        setActiveSection(ids.find((id) => visible.has(id)) ?? '');
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [pathname]);

  // The animated open/close state is opt-in after hydration: the server
  // renders the menu open (`data-open="true"`, the no-JS native path), so
  // transitions active at first paint would visibly animate the menu shut
  // on every mobile load. The flag lands one painted frame after the
  // hydration commit, so the closed state is already displayed before any
  // transition exists, and every later toggle animates.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setNavAnimated(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const showToggle = hydrated && mobile;
  const expanded = showToggle && open;

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      setOpen(false);
      toggleRef.current?.focus();
    }
  }

  // On the home page the logo glides back to the hero in place (a plain link would reload).
  function handleHome(event: MouseEvent<HTMLAnchorElement>) {
    if (pathname !== '/' || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey)
      return;
    event.preventDefault();
    window.scrollTo({ top: 0 });
    if (hash) void navigate('/', { replace: true, preventScrollReset: true });
  }

  function handleNavigate(href: string) {
    if (!mobile) return;
    setOpen(false);
    focusDestination(href);
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <header className="site-header" onKeyDown={handleKeyDown}>
        <nav className="site-header-inner" aria-label="Primary">
          <div className="site-header-bar">
            <Anchor className="brand" href="/" aria-label="Denver.dev home" onClick={handleHome}>
              <span>Denver</span>
              <span className="brand-mark" aria-hidden="true">
                .dev
              </span>
            </Anchor>
            <StartupIndicator />
            {showToggle && (
              <button
                ref={toggleRef}
                type="button"
                className="nav-toggle"
                aria-expanded={expanded}
                aria-controls="primary-navigation"
                aria-label="Navigation menu"
                onClick={() => setOpen((value) => !value)}
              >
                <span className="nav-toggle-glyph" aria-hidden="true">
                  <span className="nav-toggle-bar" />
                  <span className="nav-toggle-bar" />
                </span>
              </button>
            )}
          </div>
          <ul
            id="primary-navigation"
            className="nav-list"
            data-open={mobile && !open ? 'false' : 'true'}
            data-nav-animated={navAnimated || undefined}
          >
            {NAVIGATION.map((item) => (
              <li key={item.href}>
                <Anchor
                  href={item.href}
                  aria-current={
                    pathname === '/' && activeSection === item.href.split('#')[1]
                      ? 'location'
                      : undefined
                  }
                  onClick={() => handleNavigate(item.href)}
                >
                  {item.label}
                </Anchor>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      {/* Revision round 2 (Option 2): decorative overlay scrollbar — the
          native bar is hidden in CSS; this fixed sibling of the header
          carries the reference pill without occupying layout space. */}
      <OverlayScrollbar />
      <main id="main" className="site-main" tabIndex={-1}>
        <div className="page-container">{children}</div>
      </main>
      <footer className="site-footer">
        {/* Identity bar: name + role, GitHub + copyright, then the motion
            switch. One Reveal wave keeps the 100ms-per-block cascade; the
            wrapper carries the flex-container classes so the three blocks
            are its cascade items. */}
        <Reveal className="page-container site-footer-inner">
          <div className="footer-identity" data-reveal-item="0">
            <p className="footer-name">{manifest.profile.name}</p>
            <p className="footer-role">Agentic Full-Stack Software Developer</p>
          </div>
          <div className="footer-meta" data-reveal-item="1">
            <a
              className="footer-icon-link"
              href={manifest.profile.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              <StackIcon name="github" />
              GitHub
            </a>
            <p className="footer-copy">© 2026 Denver.dev</p>
          </div>
          <div className="footer-motion" data-reveal-item="2">
            <MotionControl />
          </div>
        </Reveal>
      </footer>
    </>
  );
}
