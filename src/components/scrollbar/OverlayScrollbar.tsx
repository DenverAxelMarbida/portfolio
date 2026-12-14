import { useEffect, useRef } from 'react';

/** Show-on-scroll fade-out delay (owner spec: ~800ms idle). */
const IDLE_MS = 800;
/** Thumb floor so the pill stays visually grabbable on very long pages. */
const MIN_THUMB_PX = 32;

/**
 * Decorative stand-in for the native scrollbar the owner removed
 * (Revision round 2, Option 2): the native bar's 8px layout gutter visually
 * cut the full-bleed glass nav bar at the window's right edge, so CSS hides
 * the native bar and this fixed, `aria-hidden` track draws the D2 reference
 * pill instead — zero layout space. Hidden at rest, shown while scrolling,
 * faded out after 800ms idle, collapsed whenever the page cannot scroll, and
 * `display: none` on coarse pointers via CSS. Thumb geometry (height ∝
 * viewport/document, position ∝ scroll offset) is applied inside a
 * `requestAnimationFrame`, with writes guarded so steady scrolling only ever
 * updates the thumb's transform — never layout-affecting properties or
 * repeated attributes — keeping the main thread free for the ambient canvas
 * cadence the constellation suite measures. SSR-safe: the element renders
 * hidden on the server and every `window` read lives in an effect.
 *
 * Interaction: while visible the track accepts pointers (CSS keeps it
 * click-through at rest). Dragging the thumb (pointer capture) maps vertical
 * travel back to scroll offset and holds the bar visible until release; a
 * press on the bare track jumps the thumb to the click. Still decorative to
 * assistive tech — keyboard and screen readers use native scrolling.
 */
export function OverlayScrollbar() {
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<number | null>(null);
  const idleRef = useRef<number | null>(null);
  const heightRef = useRef(0);
  const topRef = useRef(-1);

  useEffect(() => {
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    let dragging = false;
    let dragStartY = 0;
    let dragStartScroll = 0;

    const setVisible = (visible: boolean) => {
      const next = visible ? 'true' : 'false';
      // Attribute writes are guarded: a redundant setAttribute still flags
      // style work on every scroll event.
      if (track.dataset.visible !== next) track.dataset.visible = next;
    };

    const cancelIdle = () => {
      if (idleRef.current !== null) {
        window.clearTimeout(idleRef.current);
        idleRef.current = null;
      }
    };

    const hide = () => {
      cancelIdle();
      setVisible(false);
    };

    const applyGeometry = () => {
      frameRef.current = null;
      const innerHeight = window.innerHeight;
      const scrollHeight = document.documentElement.scrollHeight;
      const maxScroll = scrollHeight - innerHeight;
      if (maxScroll <= 0) {
        // The page became unscrollable since the frame was scheduled.
        hide();
        return;
      }
      const thumbHeight = Math.min(
        Math.max((innerHeight / scrollHeight) * innerHeight, MIN_THUMB_PX),
        innerHeight,
      );
      // Thumb height depends only on the viewport/document ratio, so it is
      // written exclusively on change — steady scrolling must not dirty
      // layout, or every scrollHeight read downstream pays a full flush.
      if (heightRef.current !== thumbHeight) {
        heightRef.current = thumbHeight;
        thumb.style.height = `${thumbHeight}px`;
      }
      const thumbTop = (window.scrollY / maxScroll) * (innerHeight - thumbHeight);
      if (topRef.current !== thumbTop) {
        topRef.current = thumbTop;
        thumb.style.transform = `translateY(${thumbTop}px)`;
      }
    };

    const scheduleGeometry = () => {
      if (frameRef.current !== null) return;
      frameRef.current = requestAnimationFrame(applyGeometry);
    };

    const show = () => {
      scheduleGeometry();
      setVisible(true);
      cancelIdle();
      // A held thumb keeps the bar up; the idle fade resumes on release.
      if (dragging) return;
      idleRef.current = window.setTimeout(() => {
        setVisible(false);
        idleRef.current = null;
      }, IDLE_MS);
    };

    const handleScroll = () => {
      // An unscrollable page never shows the bar, even if a scroll event
      // fires while the layout collapses underneath it. Layout stays clean
      // during scrolling (see applyGeometry), so this read is O(1).
      if (document.documentElement.scrollHeight <= window.innerHeight) {
        hide();
        scheduleGeometry();
        return;
      }
      show();
    };

    const handleResize = () => {
      // The viewport/document ratio changed — force both writes.
      heightRef.current = 0;
      topRef.current = -1;
      scheduleGeometry();
      if (document.documentElement.scrollHeight <= window.innerHeight) hide();
    };

    const metrics = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const trackHeight = track.getBoundingClientRect().height;
      const thumbHeight = thumb.getBoundingClientRect().height;
      return { maxScroll, trackHeight, thumbHeight, travel: trackHeight - thumbHeight };
    };

    const scrollToOffset = (top: number, maxScroll: number) => {
      window.scrollTo({ top: Math.min(Math.max(top, 0), maxScroll), behavior: 'instant' });
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const { maxScroll, travel, thumbHeight } = metrics();
      if (maxScroll <= 0 || travel <= 0) return;
      event.preventDefault();
      if (event.target === thumb) {
        dragging = true;
        dragStartY = event.clientY;
        dragStartScroll = window.scrollY;
        thumb.setPointerCapture(event.pointerId);
        thumb.dataset.dragging = 'true';
        show();
      } else if (event.target === track) {
        // Native convention: the thumb centres on the click, immediately.
        const fraction =
          (event.clientY - track.getBoundingClientRect().top - thumbHeight / 2) / travel;
        scrollToOffset(Math.min(Math.max(fraction, 0), 1) * maxScroll, maxScroll);
        show();
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      // Capture lost without pointerup (buttons released elsewhere): stop.
      if (event.buttons === 0) {
        endDrag(event);
        return;
      }
      const { maxScroll, travel } = metrics();
      if (travel <= 0) return;
      // Inverse of the geometry mapping: thumb travel → scroll offset.
      scrollToOffset(
        dragStartScroll + (event.clientY - dragStartY) * (maxScroll / travel),
        maxScroll,
      );
    };

    const endDrag = (event: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      delete thumb.dataset.dragging;
      if (thumb.hasPointerCapture(event.pointerId)) thumb.releasePointerCapture(event.pointerId);
      // The page may have become unscrollable mid-drag; never re-show then.
      if (document.documentElement.scrollHeight <= window.innerHeight) hide();
      else show();
    };

    track.addEventListener('pointerdown', handlePointerDown);
    thumb.addEventListener('pointermove', handlePointerMove);
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);
    thumb.addEventListener('lostpointercapture', endDrag);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    // Position the thumb for the load-time scroll offset (e.g. a restored
    // position or a #hash) without revealing the bar at rest.
    scheduleGeometry();

    return () => {
      track.removeEventListener('pointerdown', handlePointerDown);
      thumb.removeEventListener('pointermove', handlePointerMove);
      thumb.removeEventListener('pointerup', endDrag);
      thumb.removeEventListener('pointercancel', endDrag);
      thumb.removeEventListener('lostpointercapture', endDrag);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
      cancelIdle();
    };
  }, []);

  return (
    <div ref={trackRef} className="overlay-scrollbar" data-visible="false" aria-hidden="true">
      <div ref={thumbRef} className="overlay-scrollbar-thumb" />
    </div>
  );
}
