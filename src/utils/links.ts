/**
 * Resolves a markdown href relative to the current document's filePath
 * into an internal React Router path or marks it as external.
 */
export function resolveMarkdownHref(
  href: string | undefined,
  currentFilePath: string
): { isExternal: boolean; url: string } {
  if (!href) {
    return { isExternal: false, url: '#' };
  }

  if (
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:')
  ) {
    return { isExternal: true, url: href };
  }

  if (href.startsWith('#')) {
    return { isExternal: false, url: href };
  }

  const [rawPath, hash] = href.split('#');
  const currentDir = currentFilePath.includes('/')
    ? currentFilePath.slice(0, currentFilePath.lastIndexOf('/'))
    : '';

  // Normalize path segments
  const baseParts = currentDir ? currentDir.split('/') : [];
  const relParts = rawPath.split('/');

  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      baseParts.pop();
    } else {
      baseParts.push(part);
    }
  }

  let resolved = baseParts.join('/');

  if (resolved.toUpperCase() === 'LICENSE') {
    return { isExternal: true, url: '/content/LICENSE' };
  }

  // Strip .md extension for router path
  if (resolved.endsWith('.md')) {
    resolved = resolved.slice(0, -3);
  }

  // README maps to root
  if (resolved === 'README' || resolved === '') {
    return {
      isExternal: false,
      url: hash ? `/#${hash}` : '/',
    };
  }

  return {
    isExternal: false,
    url: `/${resolved}${hash ? `#${hash}` : ''}`,
  };
}
