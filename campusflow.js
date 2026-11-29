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
    window.dispatchEvent(new Event('campusflow:themechange'));
    const toggle = document.querySelector('.cf-theme-toggle');
    if (toggle) {
      const nextTheme = theme === 'dark' ? 'light' : 'dark';
      toggle.setAttribute('aria-label', `Switch to ${nextTheme} theme`);
      toggle.title = `Switch to ${nextTheme} theme`;
      toggle.innerHTML = theme === 'dark'
        ? '<svg class="cf-theme-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg><span>Light</span>'
        : '<svg class="cf-theme-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M20.9 13A8.5 8.5 0 0 1 11 3.1 8.5 8.5 0 1 0 20.9 13Z"/><path d="m16.5 3 .6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z"/></svg><span>Dark</span>';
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

  const workspaceMain = document.querySelector('body:is(.student-workspace,.staff-workspace,.college-admin-workspace,.superadmin-workspace) .main');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (isLanding && !reducedMotion) {
    const playHomeEntrance = () => {
      const home = document.querySelector('.main-content');
      if (!home) return;
      home.classList.remove('cf-home-motion-ready');
      void home.offsetWidth;
      requestAnimationFrame(() => requestAnimationFrame(() => home.classList.add('cf-home-motion-ready')));
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', playHomeEntrance, { once:true });
    else playHomeEntrance();
    window.addEventListener('pageshow', event => { if (event.persisted) playHomeEntrance(); });
  }
  if (workspaceMain && !reducedMotion) {
    const pageSelector = '.section, .page, [role="tabpanel"]';
    const revealPage = element => {
      if (!(element instanceof HTMLElement) || !element.matches(pageSelector)) return;
      if (!element.getClientRects().length) {
        element.classList.remove('cf-section-enter');
        return;
      }
      if (element.classList.contains('cf-section-enter')) return;
      requestAnimationFrame(() => element.classList.add('cf-section-enter'));
    };
    workspaceMain.querySelectorAll(pageSelector).forEach(revealPage);
    const pageObserver = new MutationObserver(records => {
      records.forEach(record => {
        if (record.type === 'attributes') revealPage(record.target);
        record.addedNodes?.forEach(node => {
          if (!(node instanceof HTMLElement)) return;
          revealPage(node);
          node.querySelectorAll?.(pageSelector).forEach(revealPage);
        });
      });
    });
    pageObserver.observe(workspaceMain, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
  }

  function installMagneticDotGrid() {
    if (!('HTMLCanvasElement' in window) || document.getElementById('cf-magnetic-dot-grid')) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'cf-magnetic-dot-grid';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('role', 'presentation');
    const context = canvas.getContext('2d', { alpha: true });
    if (!context) return;

    const influenceRadius = 132;
    const interactivePreference = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobilePreference = window.matchMedia('(max-width: 720px), (pointer: coarse)');
    const dots = [];
    let pointer = null;
    let frame = 0;
    let interactive = false;
    let disposed = false;
    let lastFrame = 0;
    let startedAt = 0;
    let nextReformAt = 0;
    let morphStartedAt = 0;
    let morphDuration = 0;
    let reducedMotion = motionPreference.matches;

    const randomBetween = (minimum, maximum) => minimum + Math.random() * (maximum - minimum);
    const clamp = (value, minimum, maximum) => Math.max(minimum, Math.min(maximum, value));
    const createCircleTargets = (width, height) => {
      const area = width * height;
      const mobile = mobilePreference.matches;
      const count = mobile
        ? clamp(Math.round(area / 10500), 72, 138)
        : clamp(Math.round(area / 4600), 190, 420);
      const smallestSide = Math.min(width, height);
      const circleCount = mobile ? 3 : clamp(Math.round(area / 245000), 4, 8);
      const circles = [];

      for (let index = 0; index < circleCount; index += 1) {
        const radius = randomBetween(Math.max(20, smallestSide * 0.035), Math.max(34, Math.min(smallestSide * 0.19, mobile ? 116 : 205)));
        const margin = Math.min(radius + 22, smallestSide * 0.32);
        const circle = {
          x: randomBetween(margin, Math.max(margin + 1, width - margin)),
          y: randomBetween(margin, Math.max(margin + 1, height - margin)),
          radius,
          phase: randomBetween(0, Math.PI * 2)
        };
        circles.push(circle);

        if (!mobile && circles.length < circleCount + 2 && Math.random() < 0.28) {
          circles.push({ ...circle, radius: radius * randomBetween(0.48, 0.72), phase: circle.phase + Math.PI / 5 });
        }
      }

      const weights = circles.map(circle => Math.max(18, circle.radius));
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      const counts = weights.map(weight => Math.max(8, Math.floor(count * weight / totalWeight)));
      while (counts.reduce((sum, value) => sum + value, 0) > count) {
        const largest = counts.indexOf(Math.max(...counts));
        if (counts[largest] <= 8) break;
        counts[largest] -= 1;
      }
      while (counts.reduce((sum, value) => sum + value, 0) < count) {
        counts[counts.indexOf(Math.min(...counts))] += 1;
      }

      const targets = [];
      circles.forEach((circle, circleIndex) => {
        const points = counts[circleIndex];
        const rotation = randomBetween(0, Math.PI * 2);
        for (let point = 0; point < points; point += 1) {
          const angle = rotation + point / points * Math.PI * 2;
          targets.push({
            x: circle.x + Math.cos(angle) * circle.radius,
            y: circle.y + Math.sin(angle) * circle.radius,
            phase: circle.phase,
            sway: randomBetween(0, Math.PI * 2)
          });
        }
      });
      return targets;
    };

    const makeReformation = (now, first = false) => {
      const targets = createCircleTargets(window.innerWidth, window.innerHeight);
      if (first || dots.length === 0) {
        targets.forEach(target => dots.push({
          x:target.x, y:target.y, vx:0, vy:0,
          fromX:target.x, fromY:target.y, goalX:target.x, goalY:target.y,
          phase:target.phase, sway:target.sway
        }));
        startedAt = now;
      } else {
        targets.forEach((target, index) => {
          const dot = dots[index];
          dot.fromX = dot.goalX;
          dot.fromY = dot.goalY;
          dot.goalX = target.x;
          dot.goalY = target.y;
          dot.phase = target.phase;
          dot.sway = target.sway;
        });
        morphStartedAt = now;
        morphDuration = randomBetween(3.4, 5.6) * 1000;
      }
      nextReformAt = now + randomBetween(8500, 13500);
    };

    const draw = now => {
      frame = 0;
      if (disposed || document.hidden) return;
      const width = window.innerWidth;
      const height = window.innerHeight;
      const elapsed = lastFrame ? Math.min((now - lastFrame) / 1000, 0.04) : 1 / 60;
      lastFrame = now;
      const seconds = (now - startedAt) / 1000;
      if (!reducedMotion && now >= nextReformAt) makeReformation(now);

      const morph = morphDuration
        ? clamp((now - morphStartedAt) / morphDuration, 0, 1)
        : 1;
      const easedMorph = morph * morph * (3 - 2 * morph);
      if (morph >= 1) morphDuration = 0;
      context.clearRect(0, 0, width, height);
      context.fillStyle = getComputedStyle(document.body).getPropertyValue('--magnetic-dot').trim() || 'rgba(255,255,255,.36)';
      context.beginPath();

      for (const dot of dots) {
        const baseX = dot.fromX + (dot.goalX - dot.fromX) * easedMorph;
        const baseY = dot.fromY + (dot.goalY - dot.fromY) * easedMorph;
        const driftX = reducedMotion ? 0 : Math.sin(seconds * 0.31 + dot.phase) * 2.2 + Math.sin(seconds * 0.57 + dot.sway) * 0.8;
        const driftY = reducedMotion ? 0 : Math.cos(seconds * 0.27 + dot.phase) * 1.7 + Math.cos(seconds * 0.49 + dot.sway) * 0.7;
        let targetX = baseX + driftX;
        let targetY = baseY + driftY;
        if (interactive && pointer) {
          const dx = dot.x - pointer.x;
          const dy = dot.y - pointer.y;
          const distance = Math.hypot(dx, dy);
          if (distance < influenceRadius) {
            const force = (1 - distance / influenceRadius) ** 2 * 28;
            const angle = distance < 0.001 ? -Math.PI / 2 : Math.atan2(dy, dx);
            targetX += Math.cos(angle) * force;
            targetY += Math.sin(angle) * force;
          }
        }

        if (!reducedMotion) {
          const spring = 17;
          const damping = Math.exp(-6.2 * elapsed);
          dot.vx = (dot.vx + (targetX - dot.x) * spring * elapsed) * damping;
          dot.vy = (dot.vy + (targetY - dot.y) * spring * elapsed) * damping;
          dot.x += dot.vx * elapsed;
          dot.y += dot.vy * elapsed;
        } else {
          dot.x = targetX;
          dot.y = targetY;
        }
        context.moveTo(dot.x + 1.05, dot.y);
        context.arc(dot.x, dot.y, mobilePreference.matches ? 0.95 : 1.05, 0, Math.PI * 2);
      }

      context.fill();
      if (!reducedMotion) frame = requestAnimationFrame(draw);
    };

    const scheduleDraw = () => {
      if (!frame && !disposed && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const rebuildField = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      const width = Math.max(1, window.innerWidth);
      const height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      dots.length = 0;
      makeReformation(performance.now(), true);
      lastFrame = 0;
      scheduleDraw();
    };
    const onPointerMove = event => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      pointer = { x:event.clientX, y:event.clientY };
    };
    const clearPointer = () => { pointer = null; };
    const updateInteractionMode = () => {
      const shouldInteract = interactivePreference.matches && !motionPreference.matches && !mobilePreference.matches;
      if (shouldInteract === interactive) return;
      interactive = shouldInteract;
      pointer = null;
      if (interactive) {
        window.addEventListener('pointermove', onPointerMove, { passive:true });
        window.addEventListener('pointerleave', clearPointer, { passive:true });
        window.addEventListener('blur', clearPointer);
      } else {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerleave', clearPointer);
        window.removeEventListener('blur', clearPointer);
      }
      scheduleDraw();
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        pointer = null;
        if (frame) { cancelAnimationFrame(frame); frame=0; }
        lastFrame = 0;
      }
      else if (!document.hidden) scheduleDraw();
    };
    const onPageHide = event => {
      if (event.persisted) {
        pointer = null;
        if (frame) { cancelAnimationFrame(frame); frame=0; }
        return;
      }
      disposed = true;
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('resize', rebuildField);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', clearPointer);
      window.removeEventListener('blur', clearPointer);
      window.removeEventListener('campusflow:themechange', scheduleDraw);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('pagehide', onPageHide);
      interactivePreference.removeEventListener?.('change', updateInteractionMode);
      motionPreference.removeEventListener?.('change', updateInteractionMode);
      mobilePreference.removeEventListener?.('change', rebuildField);
      mobilePreference.removeEventListener?.('change', updateInteractionMode);
      canvas.remove();
    };
    const onPageShow = event => {
      if (event.persisted) {
        disposed = false;
        updateInteractionMode();
        lastFrame = 0;
        scheduleDraw();
      }
    };
    const onMotionPreferenceChange = event => {
      reducedMotion = event.matches;
      updateInteractionMode();
      scheduleDraw();
    };

    document.body.classList.add('cf-magnetic-grid');
    document.body.append(canvas);
    window.addEventListener('resize', rebuildField, { passive:true });
    window.addEventListener('campusflow:themechange', scheduleDraw);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('pagehide', onPageHide);
    interactivePreference.addEventListener?.('change', updateInteractionMode);
    motionPreference.addEventListener?.('change', onMotionPreferenceChange);
    mobilePreference.addEventListener?.('change', rebuildField);
    mobilePreference.addEventListener?.('change', updateInteractionMode);
    rebuildField();
    updateInteractionMode();
  }

  installMagneticDotGrid();
})();
