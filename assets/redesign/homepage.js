(() => {
  // Keep the page fully visible if scrolling animation is unavailable or not desired.
  if (!('IntersectionObserver' in window) || !window.matchMedia ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.gd-help-card, .gd-service');
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('motion-entered');
        observer.unobserve(entry.target); // No repeats while scrolling back up.
      }
    }
  }, { threshold: .13 });
  for (const target of targets) {
    // Above-fold elements are already readable; animate only new content on scroll.
    if (target.getBoundingClientRect().top >= window.innerHeight - 24) observer.observe(target);
  }
})();

(() => {
  const carousel = document.querySelector('.gd-hero-photo');
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll('.gd-hero-slide')];
  const controls = carousel.querySelector('.gd-hero-carousel-controls');
  const toggle = controls.querySelector('.gd-slide-toggle');
  const dots = [...controls.querySelectorAll('.gd-slide-dot')];
  if (slides.length < 2 || dots.length !== slides.length) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hold = 7500;
  let current = 0, timer = null, cleanup = null;
  let playing = !reduce.matches, hovering = false, inView = true;
  controls.hidden = false;
  function updateToggle() {
    toggle.setAttribute('aria-label', playing ? 'Pause slideshow' : 'Play slideshow');
    toggle.title = playing ? 'Pause slideshow' : 'Play slideshow';
  }
  function clearTimer() { if (timer !== null) { clearTimeout(timer); timer = null; } }
  function schedule() {
    clearTimer();
    if (playing && !hovering && inView && !document.hidden) {
      timer = setTimeout(() => { show((current + 1) % slides.length); schedule(); }, hold);
    }
  }
  function show(index) {
    if (index === current) return;
    if (cleanup !== null) clearTimeout(cleanup);
    for (const slide of slides) slide.classList.remove('is-previous');
    slides[current].classList.add('is-previous');
    slides[current].classList.remove('is-current');
    slides[current].setAttribute('aria-hidden','true');
    dots[current].removeAttribute('aria-current');
    current = index;
    slides[current].classList.add('is-current');
    slides[current].removeAttribute('aria-hidden');
    dots[current].setAttribute('aria-current','true');
    cleanup = setTimeout(() => {
      slides.forEach(slide => slide.classList.remove('is-previous'));
      cleanup = null;
    }, reduce.matches ? 0 : 1000);
  }
  function setPlaying(value) { playing = value; updateToggle(); schedule(); }
  dots.forEach((dot,index) => dot.addEventListener('click',() => { setPlaying(false); show(index); }));
  toggle.addEventListener('click',() => setPlaying(!playing));
  // Stop rotating while a keyboard user is navigating the carousel controls.
  controls.addEventListener('focusin',event => { if (event.target.matches(':focus-visible')) setPlaying(false); });
  carousel.addEventListener('mouseenter',() => { hovering = true; schedule(); });
  carousel.addEventListener('mouseleave',() => { hovering = false; schedule(); });
  document.addEventListener('visibilitychange',schedule);
  reduce.addEventListener('change',event => { if (event.matches) setPlaying(false); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      schedule();
    }, {threshold:.1});
    observer.observe(carousel);
  }
  updateToggle();schedule();
})();

(() => {
  const nav = document.querySelector('.gd-mobile-nav');
  if (!nav) return;
  const summary = nav.querySelector('summary');
  for (const link of nav.querySelectorAll('a')) link.addEventListener('click',() => { nav.open = false; });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && nav.open) { nav.open = false; summary.focus(); }
  });
})();
