(() => {
  const main = document.querySelector('main');
  if (!main || !Element.prototype.animate) return;
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const animations = new Set();
  const seen = new WeakSet();
  const cards = '.recommend-card, .events-card, .mm25-now-card, .portrait-index a, .island-discovery-card, .finder-result-card, .plan-result';
  const arrivals = `main h1, main h2, ${cards}, .akira-photo, .wedding-hero-image, .tour-listing-media`;
  document.body.classList.add('island-motion-ready');

  function play(element, frames, options) {
    if (preference.matches || !element.getClientRects().length) return;
    const animation = element.animate(frames, options);
    animation.id = 'island-motion-feedback';
    animations.add(animation);
    animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
  }
  function settle() {
    animations.forEach(animation => animation.cancel());
    animations.clear();
    document.querySelectorAll('.motion-card').forEach(resetTilt);
  }
  // Content is never hidden while waiting for an observer or a history restore.
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    let step = 0;
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      const card = entry.target.matches(cards);
      play(entry.target, card ? [{opacity:.88, translate:'0 14px'}, {opacity:1, translate:'0 0'}] : [{opacity:.8}, {opacity:1}], {
        duration: card ? 520 : 420, delay: Math.min(step++ * 45, 135), easing:'cubic-bezier(.2,.7,.2,1)'
      });
    });
  }, {threshold:.08, rootMargin:'0px 0px -24px 0px'}) : null;
  function register(root) {
    const elements = [...root.querySelectorAll(arrivals)];
    if (root.matches?.(arrivals)) elements.unshift(root);
    elements.forEach(element => {
      if (seen.has(element)) return;
      seen.add(element);
      if (element.matches(cards)) element.classList.add('motion-card');
      if (!preference.matches) observer?.observe(element);
    });
  }
  register(main);
  const updates = new MutationObserver(records => records.forEach(record => {
    record.removedNodes.forEach(node => {
      if (node.nodeType !== Node.ELEMENT_NODE || !observer) return;
      observer.unobserve(node);
      node.querySelectorAll('*').forEach(element => observer.unobserve(element));
    });
    record.addedNodes.forEach(node => { if (node.nodeType === Node.ELEMENT_NODE) register(node); });
  }));
  updates.observe(main, {childList:true, subtree:true});

  let tilted;
  let frame;
  let point;
  function resetTilt(card) {
    card.style.removeProperty('--card-tilt-x');
    card.style.removeProperty('--card-tilt-y');
  }
  function clearTilt() {
    if (frame) cancelAnimationFrame(frame);
    frame = null;
    if (tilted) resetTilt(tilted);
    tilted = null;
  }
  main.addEventListener('pointermove', event => {
    if (!pointer.matches || preference.matches || event.pointerType !== 'mouse') return;
    const card = event.target.closest('.motion-card');
    if (!card) { clearTilt(); return; }
    if (tilted !== card) { clearTilt(); tilted = card; }
    point = {x:event.clientX, y:event.clientY};
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (!tilted) return;
      const box = tilted.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = Math.max(-1, Math.min(1, (point.x - box.left) / box.width * 2 - 1));
      const y = Math.max(-1, Math.min(1, (point.y - box.top) / box.height * 2 - 1));
      tilted.style.setProperty('--card-tilt-x', `${(-y * .8).toFixed(2)}deg`);
      tilted.style.setProperty('--card-tilt-y', `${(x * .8).toFixed(2)}deg`);
    });
  }, {passive:true});
  main.addEventListener('pointerleave', clearTilt);
  window.addEventListener('blur', clearTilt);
  function press(event) {
    if (event.type === 'keydown' && !['Enter',' '].includes(event.key)) return;
    const control = event.target.closest('button, .map-button, .learn-more, .mm25-guide-button, .mm25-creative-button');
    if (!control || control.disabled || control.getAttribute('aria-disabled') === 'true') return;
    play(control, [{scale:1}, {scale:.975}, {scale:1}], {duration:200, easing:'ease-out'});
  }
  main.addEventListener('pointerdown', press);
  main.addEventListener('keydown', press);

  const navGroups = [...document.querySelectorAll('.page-nav')].map(nav => [...nav.querySelectorAll('a[href^="#"]')].map(link => {
    const id = decodeURIComponent(link.hash.slice(1));
    return {link, target:document.getElementById(id)};
  }).filter(item => item.target)).filter(group => group.length);
  let navFrame;
  function updateNav() {
    navFrame = null;
    navGroups.forEach(group => {
      let current;
      const line = Math.min(220, innerHeight * .3);
      group.forEach(item => { if (item.target.getBoundingClientRect().top <= line) current = item; });
      group.forEach(item => {
        const active = item === current;
        item.link.classList.toggle('is-section-current', active);
        if (active) item.link.setAttribute('aria-current','location');
        else if (item.link.getAttribute('aria-current') === 'location') item.link.removeAttribute('aria-current');
      });
    });
  }
  function scheduleNav() { if (!navFrame && navGroups.length) navFrame = requestAnimationFrame(updateNav); }
  window.addEventListener('scroll', scheduleNav, {passive:true});
  window.addEventListener('resize', scheduleNav, {passive:true});
  window.addEventListener('pageshow', () => { settle(); clearTilt(); scheduleNav(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { settle(); clearTilt(); } });
  preference.addEventListener('change', () => { settle(); clearTilt(); if (preference.matches) observer?.disconnect(); });
  scheduleNav();

  document.querySelectorAll('.photo-lightbox img, .photo-viewer img').forEach(image => {
    image.addEventListener('load', () => {
      const container = image.closest('.photo-lightbox, .photo-viewer');
      if (container.hidden || (container instanceof HTMLDialogElement && !container.open)) return;
      play(image, [{opacity:.65, scale:.985}, {opacity:1, scale:1}], {duration:280, easing:'ease-out'});
    });
  });
})();
