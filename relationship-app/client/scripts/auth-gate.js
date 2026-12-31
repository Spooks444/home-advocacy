(function () {
  function requireLogin() {
    let session = null;
    try {
      const raw = localStorage.getItem('relationship-app:session');
      if (raw) session = JSON.parse(raw);
    } catch {}
    if (!session || !session.token || !session.profileId) {
      const page = document.querySelector('[data-page="portal"]');
      if (page) window.location = '#portal';
    }
  }
  window.addEventListener('hashchange', requireLogin, { once: false });
  window.addEventListener('DOMContentLoaded', requireLogin);
})();
