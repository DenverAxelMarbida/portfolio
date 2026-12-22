/** @param {string} value */
const escapeHtml = (value) => value.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * @param {string} markup @param {string} assets @param {number} status
 * @param {{ title?: string | undefined, description?: string | undefined }} head per-page title and meta description
 */
export function createDocument(markup, assets, status = 200, head = {}) {
  const title = escapeHtml(
    head.title ?? (status === 404 ? 'Page not found · Denver Axel Marbida' : 'Denver Axel Marbida'),
  );
  const description = head.description
    ? `\n    <meta name="description" content="${escapeHtml(head.description)}">`
    : '';
  const template = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title>${description}
    <link rel="icon" href="data:,">
    ${assets}
  </head>
  <body>
    <div id="root"><!--app-html--></div>
  </body>
</html>`;
  // React has escaped text already; a callback preserves literal $ replacement patterns.
  return template.replace('<!--app-html-->', () => markup);
}
