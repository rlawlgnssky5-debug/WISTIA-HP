(() => {
  // Keep campaign attribution across the new home → detail navigation.
  const campaign = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (/^(?:utm_\w+|fbclid|gclid|meta_test_code)$/i.test(key)) campaign.set(key, value);
  }
  if (campaign.toString()) {
    for (const link of document.querySelectorAll('a[href^="/"]')) {
      const target = new URL(link.href);
      if (target.origin !== location.origin) continue;
      campaign.forEach((value, key) => target.searchParams.set(key, value));
      link.href = target.pathname + target.search + target.hash;
    }
  }
  const open = document.getElementById('menuToggle');
  const menu = document.getElementById('mainMenu');
  if (typeof menu.showModal === 'function') {
    open.hidden = false;
    open.addEventListener('click', () => {
      menu.showModal();
      open.setAttribute('aria-expanded', 'true');
    });
    menu.addEventListener('click', event => {
      if (event.target === menu || event.target.closest('a')) menu.close();
    });
    menu.addEventListener('close', () => {
      open.setAttribute('aria-expanded', 'false');
      open.focus({ preventScroll: true });
    });
    window.addEventListener('pageshow', () => { if (menu.open) menu.close(); });
  }
  window.wistiaMeta?.trackPageView();
  window.wistiaAnalytics?.startPageTracking('/');
})();
