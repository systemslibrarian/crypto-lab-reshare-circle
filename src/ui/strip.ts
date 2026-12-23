/**
 * The exhibit strip in index.html is a jump menu: one in-page link per exhibit.
 * This marks the link of the exhibit being read with aria-current="true": the
 * last exhibit whose top has passed a line just under the sticky top bar, which
 * is where a strip link lands it (scroll-margin-top in styles.css).
 *
 * The exhibits exist only once the first deal has finished, so the returned
 * update is called again by main.ts after they are on the page.
 */
export function mountExhibitStrip(root: ParentNode = document): () => void {
  const links = Array.from(
    root.querySelectorAll<HTMLAnchorElement>('.exhibit-strip a.exhibit-strip-item[href^="#"]'),
  );

  const update = (): void => {
    const bar = document.querySelector('.cl-topbar');
    const line = (bar ? bar.getBoundingClientRect().bottom : 0) + 32;
    let current: HTMLAnchorElement | null = null;
    for (const link of links) {
      const target = document.getElementById(link.hash.slice(1));
      if (target && target.getBoundingClientRect().top <= line) current = link;
    }
    for (const link of links) {
      if (link === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };

  // Browsers fire scroll at most once per frame, so update needs no throttle.
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('hashchange', update);
  update();
  return update;
}
