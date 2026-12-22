import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../icons/ArrowIcon';
import type { PublicProject } from '../../../scripts/content/schema';

export function ProjectCard({ project }: { project: PublicProject }) {
  const cover = project.screenshots[0];
  const [coverFailed, setCoverFailed] = useState(false);
  // A cover that already failed before hydration never fires onError again.
  const failRef = (element: HTMLImageElement | null) => {
    if (element?.complete && element.naturalWidth === 0) setCoverFailed(true);
  };

  return (
    <article className="project-card" data-reveal-item="0">
      {/* CP7 T4 rework: every card is item 0 of its own arrival wave. Cards
          sharing a grid row arrive in the same observer batch and share a
          visual-row cascade slot, so a row reveals together without any
          DOM-position delay forced onto the mobile stacked layout. */}
      {cover && !coverFailed && (
        <div className="project-card-cover">
          <img
            src={`/media/${cover.assetPath}`}
            alt={cover.alt}
            width={cover.width}
            height={cover.height}
            loading="lazy"
            decoding="async"
            ref={failRef}
            onError={() => setCoverFailed(true)}
          />
        </div>
      )}
      <div className="project-card-body">
        {/* The "View Details" button is the card's only link; the title is
            plain text. The carousel lives on the case-study page only. */}
        {project.category && (
          <p className="project-card-eyebrow">
            {[project.category, project.year].filter(Boolean).join(' · ')}
          </p>
        )}
        <h3>{project.headline}</h3>
        <p className="project-card-name">{project.displayName}</p>
        <p className="project-card-summary">{project.cardOutcome ?? project.summary}</p>
        {project.technologies.length > 0 && (
          <ul className="project-card-chips" aria-label="Technologies">
            {project.technologies.slice(0, 3).map((technology) => (
              <li key={technology.name}>{technology.name}</li>
            ))}
          </ul>
        )}
        <Link
          className="project-card-cta"
          to={`/projects/${project.slug}/`}
          aria-label={`View details: ${project.headline}`}
        >
          View Details
          <span className="project-card-cta-arrow" aria-hidden="true">
            <ArrowIcon />
          </span>
        </Link>
      </div>
      {/* Decorative neon edge lighting: a dim gradient ring (CSS ::before),
          three highlights that travel the border, an outer glow, and a faint
          diagonal sweep. Pure CSS (see .glass-edge); hover/focus only raises
          ring brightness and glow. */}
      <span className="glass-edge" aria-hidden="true">
        <i className="glass-glint" />
        <i className="glass-glint" />
        <i className="glass-glint" />
        <span className="glass-sweep-clip">
          <i className="glass-sweep" />
        </span>
      </span>
    </article>
  );
}
