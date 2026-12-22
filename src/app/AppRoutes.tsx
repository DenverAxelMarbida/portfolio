import { useEffect, useLayoutEffect } from 'react';
import {
  Link,
  NavigationType,
  Route,
  Routes,
  useLocation,
  useNavigationType,
  useParams,
} from 'react-router-dom';
import { pageHead } from './pageHead';
import { REVEAL_JUMP_WINDOW_MS } from '../components/motion/revealPolicy';
import { getStaticPaths } from './staticPaths';
import { SiteLayout } from './SiteLayout';
import { manifest } from '../content/manifest';
import { HomePage } from '../pages/HomePage';
import { getProjectBySlug, getPublishedProjects } from '../content/selectors';
import { ProjectPage } from '../pages/ProjectPage';
import { MotionPreferencesProvider } from '../components/motion/MotionPreferences';

function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p>That page is unavailable.</p>
      <Link to="/">Back to home</Link>
    </>
  );
}

function ProjectRoute() {
  const { slug } = useParams();
  const project = getProjectBySlug(manifest, slug ?? '');
  if (!project) return <NotFound />;
  const all = getPublishedProjects(manifest);
  const at = all.indexOf(project);
  const previous = all[(at + all.length - 1) % all.length] ?? project;
  const next = all[(at + 1) % all.length] ?? project;
  // key: each project mounts fresh, so its entrance and reveal waves replay identically from a card, next or previous.
  return <ProjectPage key={project.slug} project={project} previous={previous} next={next} />;
}

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * After an in-app (PUSH) navigation the browser does no scroll or focus of its
 * own: jump to the hash target (or the top), move focus there for assistive
 * tech (a mouse-driven programmatic focus draws no ring), and sync the head.
 * The first load and back/forward (POP) are left to the browser.
 */
function useRouteEffects() {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();
  useIsomorphicLayoutEffect(() => {
    if (type !== NavigationType.Push) return;
    const { title, description } = pageHead(pathname);
    document.title = title ?? 'Denver Axel Marbida';
    let meta = document.querySelector('meta[name="description"]');
    if (description) {
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'description');
        document.head.append(meta);
      }
      meta.setAttribute('content', description);
    } else meta?.remove();
    // A new page starts at the top in place. A hash target is then reached by the glide
    // below, so every section on the way arms and plays its reveal wave instead of being
    // classed as a teleport.
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!hash) document.getElementById('main')?.focus({ preventScroll: true });
    // Keyed on the navigation entry, so a repeat click on the same link re-scrolls.
  }, [key]);
  // Passive effect: runs after the new page's Reveal effects have armed their waves.
  // 'auto' follows the CSS rule, so it glides unless motion is paused or reduced.
  useEffect(() => {
    if (type !== NavigationType.Push || !hash) return;
    const go = () => {
      const target = document.getElementById(hash.slice(1));
      target?.scrollIntoView({ behavior: 'auto' });
      target?.focus({ preventScroll: true });
    };
    if (getComputedStyle(document.documentElement).scrollBehavior !== 'smooth') {
      go();
      return;
    }
    // The reset jump above is a recorded scroll "teleport" for REVEAL_JUMP_WINDOW_MS; a glide
    // that starts inside it would have its waves skipped, so wait it out (hero shows meanwhile).
    const timer = setTimeout(go, REVEAL_JUMP_WINDOW_MS + 60);
    return () => clearTimeout(timer);
  }, [key, hash, type]);
}

function RouteContent() {
  const { pathname } = useLocation();
  useRouteEffects();
  if (!getStaticPaths().includes(pathname)) return <NotFound />;
  return (
    <Routes>
      <Route path="/" element={<HomePage manifest={manifest} />} />
      <Route path="/projects/:slug/" element={<ProjectRoute />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export function AppRoutes() {
  return (
    <MotionPreferencesProvider>
      <SiteLayout>
        <RouteContent />
      </SiteLayout>
    </MotionPreferencesProvider>
  );
}
