// Shared behavior for the event header on every top-level event page.
const header = document.querySelector('.site-head');
if (header) {
  const toggle = header.querySelector('.nav-toggle');
  const navigation = header.querySelector('#primary-navigation');
  if (toggle && navigation) {
    header.dataset.enhanced = 'true';
    const closeMenu = () => {
      header.dataset.menuOpen = 'false';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.textContent = 'Menu';
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      header.dataset.menuOpen = String(open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close menu' : 'Menu';
    });
    header.addEventListener('keydown', event => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        closeMenu();
        toggle.focus();
      }
    });
    navigation.addEventListener('click', event => {
      if (event.target.closest('a')) closeMenu();
    });
    const size = () => document.documentElement.style.setProperty('--site-header-height', `${header.offsetHeight}px`);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(header);
    size();
    closeMenu();
  }

  const eventHomepage = !!document.querySelector('#event-home');
  if (!eventHomepage) {
    const current = location.pathname.startsWith('/api/community') ? 'community' : 'tournaments';
    for (const link of header.querySelectorAll('[data-page]')) {
      if (link.dataset.page === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    // These links are presentation only. The existing server still authorizes every request.
    let requestNumber = 0;
    async function refreshAccount() {
      const request = ++requestNumber;
      const organizer = header.querySelector('#event-organizer-link');
      const account = header.querySelector('#event-account-link, #community-account');
      const teamReview = document.querySelector('.community-tabs a[href="#organizer"]');
      organizer.hidden = true;
      if (teamReview) teamReview.hidden = true;
      try {
        const response = await fetch('/api/event/session', {cache: 'no-store', signal: AbortSignal.timeout(9000)});
        if (!response.ok) throw new Error('Signed out');
        const session = await response.json();
        if (request !== requestNumber) return;
        account.textContent = 'Your account';
        organizer.hidden = !(session.owner || session.universal || session.news || session.branches?.length);
        if (teamReview) teamReview.hidden = !session.branches?.length;
      } catch {
        if (request === requestNumber) account.textContent = 'Sign in';
      }
    }
    refreshAccount();
    window.addEventListener('focus', refreshAccount);
    window.addEventListener('pageshow', event => { if (event.persisted) refreshAccount(); });
  }
}
