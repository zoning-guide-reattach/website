const root = document.documentElement;
const themeToggle = document.querySelector('[data-theme-toggle]');
const menuToggle = document.querySelector('[data-menu-toggle]');
const menu = document.getElementById('mobile-menu');
const backToTop = document.getElementById('back-to-top');

const THEME_STORAGE_KEY = 'theme-preference';

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'dark' || stored === 'light' ? stored : null;
  } catch (e) {
    return null;
  }
}

function storeTheme(value) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch (e) {
    // localStorage nicht verfügbar (z. B. eingeschränkter privater Modus) - Themewahl gilt dann nur für diese Sitzung.
  }
}

let theme = readStoredTheme() || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
root.setAttribute('data-theme', theme);

function setThemeIcon(theme) {
  themeToggle.innerHTML = theme === 'dark'
    ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"></path></svg>'
    : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';
}

if (themeToggle) {
  setThemeIcon(theme);
  themeToggle.addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    setThemeIcon(theme);
    storeTheme(theme);
  });
}

if (menuToggle && menu) {
  menuToggle.addEventListener('click', function () {
    const open = menu.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  });

  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    menu.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Menü öffnen');
  }));
}

const mainSections = [...document.querySelectorAll('[data-main-section]')];
const subSections = [...document.querySelectorAll('[data-sub-section]')];
const mainLinks = [...document.querySelectorAll('[data-main-link]')];
const tocGroupLinks = [...document.querySelectorAll('[data-group-link]')];
const tocSubLinks = [...document.querySelectorAll('[data-sub-link]')];
const tocGroups = [...document.querySelectorAll('.toc-group')];

let ticking = false;
let manualNavigationUntil = 0;

function clearMainActive() {
  mainLinks.forEach(link => link.classList.remove('active'));
  tocGroupLinks.forEach(link => link.classList.remove('active'));
  tocGroups.forEach(group => group.classList.add('collapsed'));
}

function setActiveMain(id) {
  clearMainActive();
  mainLinks
    .filter(link => link.dataset.mainLink === id)
    .forEach(link => link.classList.add('active'));

  tocGroupLinks
    .filter(link => link.dataset.groupLink === id)
    .forEach(link => link.classList.add('active'));

  const group = document.querySelector(`.toc-group[data-group="${id}"]`);
  if (group) group.classList.remove('collapsed');
}

function setActiveSub(ids) {
  const idList = Array.isArray(ids) ? ids : (ids ? [ids] : []);
  tocSubLinks.forEach(link => link.classList.remove('active'));
  if (!idList.length) return;

  tocSubLinks
    .filter(link => idList.includes(link.dataset.subLink))
    .forEach(link => link.classList.add('active'));
}

function getMainAtScroll() {
  if (window.scrollY <= 80) return 'top';

  const viewportBottom = window.scrollY + window.innerHeight;
  const documentBottom = document.documentElement.scrollHeight;

  if (documentBottom - viewportBottom <= 80) return 'kontakt';

  const marker = Math.max(140, window.innerHeight * 0.22);
  let current = 'top';

  for (const section of mainSections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= marker) current = section.dataset.mainSection;
  }

  return current;
}

function getSubAtScroll(activeMain) {
  if (activeMain !== 'projekte') return [];

  const relevant = subSections.filter(
    section => section.dataset.parentSection === activeMain
  );

  const offset = Math.max(window.innerHeight * 0.28, 90);
  let currentTop = null;

  for (const section of relevant) {
    const top = section.getBoundingClientRect().top;
    if (top <= offset) currentTop = top;
  }

  if (currentTop === null) return [];

  // Im 2-spaltigen Grid stehen zwei Projektkarten auf gleicher Hoehe (eine "Reihe") -
  // beide gelten als aktuell sichtbar, nicht nur die zuletzt im DOM stehende Karte.
  return relevant
    .filter(section => Math.abs(section.getBoundingClientRect().top - currentTop) < 2)
    .map(section => section.dataset.subSection);
}

function updateNavigation() {
  if (Date.now() < manualNavigationUntil) return;

  const activeMain = getMainAtScroll();
  setActiveMain(activeMain);
  setActiveSub(getSubAtScroll(activeMain));
}

function updateBackToTopVisibility() {
  if (!backToTop) return;
  backToTop.classList.toggle('visible', window.scrollY > 480);
}

function onScroll() {
  if (!ticking) {
    window.requestAnimationFrame(() => {
      updateNavigation();
      updateBackToTopVisibility();
      ticking = false;
    });
    ticking = true;
  }
}

function handleNavClick(targetId, subId = null) {
  manualNavigationUntil = Date.now() + 700;
  setActiveMain(targetId);
  setActiveSub(subId);
}

mainLinks.forEach(link => {
  link.addEventListener('click', () => {
    handleNavClick(link.dataset.mainLink);
  });
});

tocGroupLinks.forEach(link => {
  link.addEventListener('click', () => {
    handleNavClick(link.dataset.groupLink);
  });
});

tocSubLinks.forEach(link => {
  link.addEventListener('click', () => {
    handleNavClick('projekte', link.dataset.subLink);
  });
});

updateNavigation();
updateBackToTopVisibility();

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);

// E-Mail Kontakt: ein gemeinsamer Reveal-Zustand für die ganze Seite.
// Ein Klick auf einen der Buttons (Kontaktbereich oder Footer) blendet die E-Mail an allen Stellen gleichzeitig ein,
// statt dass jeder Button einen eigenen, unabhängigen Zustand hätte.
const ENCODED_CONTACT_EMAIL = "a29udGFrdEBpdHMtZGl0ei5kZQ==";

function revealEmailEverywhere() {
    const email = atob(ENCODED_CONTACT_EMAIL);

    document.querySelectorAll('.show-email').forEach(button => {
        button.style.display = "none";
    });

    document.querySelectorAll('.email-link').forEach(link => {
        link.href = "mailto:" + email;
        link.textContent = email;
        link.style.display = "inline";
    });
}

document.querySelectorAll('.show-email').forEach(button => {
    button.addEventListener('click', function (e) {
        e.preventDefault();
        revealEmailEverywhere();
        // Der Button verschwindet direkt nach dem Klick - der Fokus soll dabei nicht verloren gehen,
        // sondern auf den nun sichtbaren E-Mail-Link im selben Bereich springen.
        const container = button.closest('.contact-actions, .footer-links');
        const link = container ? container.querySelector('.email-link') : null;
        if (link) link.focus();
    });
});