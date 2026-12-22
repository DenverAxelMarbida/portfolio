import { manifest } from '../content/manifest';
import { getProjectBySlug } from '../content/selectors';

/** Per-page title and description; undefined means "keep the site default". */
export function pageHead(pathname: string) {
  const slug = /^\/projects\/([^/]+)\/$/.exec(pathname)?.[1];
  const project = slug ? getProjectBySlug(manifest, slug) : undefined;
  return {
    title: project ? `${project.headline} · Denver Axel Marbida` : undefined,
    description: project?.summary,
  };
}
