(() => {
  const themeKey = 'campusflow-theme';
  const isLanding = document.body.classList.contains('main-content') || Boolean(document.querySelector('.main-content'));
  const isRoleDashboard = document.body.matches('.student-workspace, .staff-workspace, .college-admin-workspace, .superadmin-workspace');
  let savedTheme = null;
  try { savedTheme = localStorage.getItem(themeKey); } catch { /* Keep the page usable when storage is disabled. */ }
  const initialTheme = savedTheme === 'dark' || savedTheme === 'light' ? savedTheme : (isLanding || isRoleDashboard ? 'dark' : 'light');

  function setTheme(theme) {
    document.body.dataset.theme = theme;
    try { localStorage.setItem(themeKey, theme); } catch { /* The current page theme still applies without persistence. */ }
    const toggle = document.querySelector('.cf-theme-toggle');
    if (toggle) {
      const nextTheme = theme === 'dark' ? 'light' : 'dark';
      toggle.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
      toggle.title = `Switch to ${nextTheme} theme`;
      toggle.innerHTML = theme === 'dark'
        ? '<span class="cf-theme-icon" aria-hidden="true">☼</span><span>Light</span>'
        : '<span class="cf-theme-icon" aria-hidden="true">◐</span><span>Dark</span>';
    }
  }

  setTheme(initialTheme);

  const toggle = document.createElement('button');
  toggle.className = 'cf-theme-toggle';
  toggle.type = 'button';
  toggle.addEventListener('click', () => setTheme(document.body.dataset.theme === 'dark' ? 'light' : 'dark'));

  const headerTarget = document.querySelector('.header-right')
    || document.querySelector('.main-content header .header-container')
    || document.querySelector('.main-content header nav')
    || document.querySelector('body > header');
  if (headerTarget) {
    toggle.classList.add('cf-theme-toggle-inline');
    headerTarget.append(toggle);
  } else {
    toggle.classList.add('cf-theme-toggle-floating');
    document.body.append(toggle);
  }
  setTheme(initialTheme);

  const registrationProgress = document.getElementById('cfRegistrationProgress');
  const stepTwo = document.getElementById('step2');
  if (registrationProgress && stepTwo) {
    const updateProgress = () => {
      const isProfileStep = !stepTwo.classList.contains('hidden');
      registrationProgress.dataset.step = isProfileStep ? '2' : '1';
      registrationProgress.querySelector('small').textContent = isProfileStep
        ? 'Step 2 of 2 · Profile details'
        : 'Step 1 of 2 · Account setup';
    };
    new MutationObserver(updateProgress).observe(stepTwo, { attributes: true, attributeFilter: ['class'] });
    updateProgress();
  }

  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const revealSections = document.querySelectorAll('.platform-section, .features-section, .about-section, .contact-section, .final-cta');
    revealSections.forEach(section => section.classList.add('cf-reveal'));
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('cf-in-view');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });
    revealSections.forEach(section => revealObserver.observe(section));
  }
})();
