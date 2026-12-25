const root = document.documentElement;
const loader = document.querySelector('#loading-screen');
const siteMotion = matchMedia('(prefers-reduced-motion: reduce)');

function waitForImage(img) {
  return img.decode().catch(() => {
    // A failed portrait request must not block navigation.
  });
}

async function revealHome() {
  if (!root.classList.contains('is-loading')) return;
  const page = [...document.querySelectorAll('.site-header, main, footer')];
  page.forEach(element => { element.inert = true; });
  loader.hidden = false;

  const assets = Promise.allSettled([
    waitForImage(document.querySelector('.portrait-window img')),
    document.fonts.ready,
  ]);
  // Let users enter even if a request hangs on a slow connection.
  let timeout;
  await Promise.race([assets, new Promise(resolve => { timeout = setTimeout(resolve, 700); })]);
  clearTimeout(timeout);
  if (!siteMotion.matches) {
    await loader.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 140, easing: 'ease-out', fill: 'forwards',
    }).finished.catch(() => {});
  }

  loader.hidden = true;
  page.forEach(element => { element.inert = false; });
  root.classList.remove('is-loading');
  if (!siteMotion.matches) {
    document.querySelector('.hero-copy').animate([
      { opacity: .65, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 330, easing: 'ease-out' });
  }
}

function highlightSection() {
  const links = [...document.querySelectorAll('nav a')];
  for (const link of links) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}

let sectionTransition;
addEventListener('hashchange', () => {
  highlightSection();
  sectionTransition?.cancel();
  if (siteMotion.matches) return;
  const section = [...document.querySelectorAll('main > section[id]')]
    .find(item => '#' + item.id === location.hash);
  if (!section) return;
  sectionTransition = section.animate([
    { clipPath: 'inset(0 9% 0 0)', opacity: .65 },
    { clipPath: 'inset(0)', opacity: 1 },
  ], { duration: 320, easing: 'cubic-bezier(.2,.7,.2,1)' });
});
highlightSection();
revealHome();

const drawerHeader = document.querySelector('.site-header');
const drawerToggle = document.querySelector('.menu-toggle');
const drawer = document.querySelector('#main-navigation');
const drawerBreakpoint = matchMedia('(max-width: 700px)');

function closeDrawer(restoreFocus = false) {
  drawerToggle.setAttribute('aria-expanded', 'false');
  drawerHeader.classList.remove('drawer-open');
  if (restoreFocus) drawerToggle.focus();
}

drawerHeader.classList.add('has-drawer');
drawerToggle.hidden = false;
drawerToggle.addEventListener('click', () => {
  if (drawerHeader.classList.contains('drawer-open')) {
    closeDrawer();
    return;
  }
  drawerToggle.setAttribute('aria-expanded', 'true');
  drawerHeader.classList.add('drawer-open');
});
drawer.addEventListener('click', event => {
  if (event.target.closest('a') && drawerBreakpoint.matches) closeDrawer(true);
});
drawerBreakpoint.addEventListener('change', () => closeDrawer());
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && drawerHeader.classList.contains('drawer-open')) closeDrawer(true);
});
document.addEventListener('pointerdown', event => {
  if (drawerHeader.classList.contains('drawer-open') && !drawerHeader.contains(event.target)) closeDrawer();
});

if (!siteMotion.matches && 'IntersectionObserver' in window) {
  const sectionsInView = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      sectionsInView.unobserve(entry.target);
      if (siteMotion.matches) continue;
      entry.target.animate([
        { opacity: .15, transform: 'translateY(16px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ], { duration: 420, easing: 'cubic-bezier(.2,.75,.3,1)' });
    }
  }, { threshold: .18 });
  document.querySelectorAll('[data-reveal]').forEach(item => sectionsInView.observe(item));
}
