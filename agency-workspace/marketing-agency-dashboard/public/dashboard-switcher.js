(() => {
  const picker = document.getElementById('dashboard-picker');
  const frame = document.getElementById('dashboard-frame');
  const embedded = document.getElementById('embedded-dashboard');
  const views = [...document.querySelectorAll('main .view')];
  const footer = document.querySelector('main footer');
  const refresh = document.getElementById('refresh');
  if (!picker || !frame || !embedded) return;

  const sources = {
    admin: '/admin-dashboard.html?embedded=1',
    analytics: '/pds-dashboard.html?embedded=1'
  };
  let loaded = '';
  function select(mode) {
    const working = mode === 'working';
    views.forEach(view => view.classList.toggle('hidden', !working || !view.classList.contains('view-dashboard')));
    if (working) {
      document.getElementById('view-dashboard')?.classList.remove('hidden');
      embedded.classList.add('hidden');
      if (footer) footer.classList.remove('hidden');
      if (refresh) refresh.classList.remove('hidden');
    } else {
      views.forEach(view => view.classList.add('hidden'));
      embedded.classList.remove('hidden');
      if (footer) footer.classList.add('hidden');
      if (refresh) refresh.classList.add('hidden');
      const next = sources[mode];
      if (next && loaded !== next) {
        frame.src = next;
        loaded = next;
      }
    }
    document.querySelectorAll('[data-dashboard-mode]').forEach(button => {
      button.classList.toggle('active', button.dataset.dashboardMode === mode);
    });
    picker.value = mode;
    const crumb = document.getElementById('crumb');
    if (crumb) crumb.textContent = mode === 'working' ? 'Dashboard' : mode === 'admin' ? 'Admin Dashboard' : 'Analytics Dashboard';
  }
  picker.addEventListener('change', () => select(picker.value));
  document.querySelectorAll('[data-dashboard-mode]').forEach(button => button.addEventListener('click', () => select(button.dataset.dashboardMode)));
  select('working');
})();