  // Buttons pre-select the reason; trip fields show for cab and delivery
  const reason = document.getElementById('reason');
  function showTrip() {
    for (const [id, enabled] of [['trip', /cab|delivery/i.test(reason.value)], ['lost', /lost|found/i.test(reason.value)]]) {
      const group = document.getElementById(id);
      group.hidden = !enabled;
      group.querySelectorAll('input, select, textarea').forEach(field => { field.disabled = !enabled; });
    }
  }
  reason.addEventListener('change', showTrip);
  showTrip();
  document.querySelectorAll('[data-reason]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); closeNav(); reason.value = a.dataset.reason; showTrip();
    document.getElementById('contact').scrollIntoView();
  }));

  // Missing pet posts come from missing.json
  fetch('missing.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error('Missing pets unavailable'); return r.json(); }).then(pets => {
    if (!Array.isArray(pets) || !pets.length) return;
    const list = document.getElementById('missingList');
    list.textContent = '';
    pets.filter(p => p && typeof p === 'object').forEach(p => {
      const card = document.createElement('div'); card.className = 'product-card';
      const photo = safePhotoURL(p.photo);
      if (photo) {
        const box = document.createElement('div'); box.className = 'product-img';
        const img = document.createElement('img'); img.src = photo; img.alt = String(p.name || 'Pet'); box.append(img); card.append(box);
      }
      const body = document.createElement('div'); body.className = 'product-body';
      [['product-name', p.name], ['product-desc', p.description], ['product-desc', (p.status === 'found' ? 'Found: ' : 'Lost: ') + p.area + ', ' + p.date]].forEach(([c, t]) => {
        const el = document.createElement('div'); el.className = c; el.textContent = t; body.append(el);
      });
      card.append(body); list.append(card);
    });
  }).catch(() => {});

  // Sticky nav
  const nav = document.getElementById('nav');
  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 60);
    updateActiveNav();
  });

  // Smooth scroll with nav offset for every anchor button/link
  document.querySelectorAll('a[href^="#"]:not([data-reason])').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const id = this.getAttribute('href');
      if (id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const offset = nav.offsetHeight + 16;
      const top = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      closeNav();
    });
  });

  // Active nav link highlighting
  const sections = document.querySelectorAll('section[id], div[id]');
  const navLinks = document.querySelectorAll('.gd-nav-links a');
  function updateActiveNav() {
    let current = '';
    sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - nav.offsetHeight - 40) current = s.id;
    });
    navLinks.forEach(link => {
      link.classList.toggle('active', link.getAttribute('href') === '#' + current);
    });
  }
  updateActiveNav();

  // Mobile nav
  function openNav() {
    document.getElementById('mobileNav').open = true;
  }
  function closeNav() {
    document.getElementById('mobileNav').open = false;
  }
  function closeNavOutside(e) {
    if (e.target === document.getElementById('mobileNav')) closeNav();
  }

  // Scroll-triggered fade-up
  const fadeEls = document.querySelectorAll('.fade-up');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.08 });
  fadeEls.forEach(el => io.observe(el));

  // Scroll background blending
  (function() {
    const bgSections = document.querySelectorAll('[data-bg]');
    function updateBodyBg() {
      const trigger = window.scrollY + window.innerHeight * 0.45;
      let active = null;
      bgSections.forEach(s => {
        if (s.offsetTop <= trigger) active = s;
      });
      if (active) document.body.style.backgroundColor = active.dataset.bg;
    }
    window.addEventListener('scroll', updateBodyBg, { passive: true });
    updateBodyBg();
  })();


  // Contact form: preserve native HTTPS POST if scripts fail. Fetch uses the same action.
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  let submitting = false;
  const maxPhotoBytes = 5 * 1024 * 1024;
  function statusMessage(message) { formStatus.textContent = message; }
  contactForm.addEventListener('submit', async e => {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget;
    showTrip();
    const input = document.getElementById('photo');
    const photo = input.disabled ? null : input.files[0];
    if (photo && (!['image/jpeg', 'image/png', 'image/webp'].includes(photo.type) ||
        !/\.(?:jpe?g|png|webp)$/i.test(photo.name) || photo.size > maxPhotoBytes)) {
      statusMessage('Please choose a JPEG, PNG or WebP image no larger than 5 MB, or remove the photo.');
      return;
    }
    const data = new FormData(form);
    if (!photo) data.delete('photo');
    const btn = form.querySelector('.form-submit');
    submitting = true;
    btn.disabled = true;
    btn.textContent = 'Sending…';
    btn.style.background = '';
    statusMessage('');
    try {
      const res = await fetch(form.action, {
        method: 'POST', body: data, headers: { 'Accept': 'application/json' },
        credentials: 'omit', redirect: 'error'
      });
      if (res.ok) {
        btn.textContent = 'Message sent ✓';
        btn.style.background = 'var(--green-dark)';
        form.reset();
        showTrip();
        statusMessage('Your message was sent.');
      } else {
        btn.textContent = 'Send message';
        if (res.status === 413 || res.status === 415) {
          statusMessage('The attachment was not accepted. Remove it or choose a smaller photo, then try again.');
        } else if (res.status === 429) {
          statusMessage('Too many requests. Please wait before trying again.');
        } else {
          statusMessage('Your message was not confirmed. Please check before trying again.');
        }
      }
    } catch {
      btn.textContent = 'Send message';
      statusMessage('Delivery could not be confirmed. Please wait before trying again to avoid a duplicate.');
    } finally {
      const sent = btn.textContent === 'Message sent ✓';
      if (sent) {
        setTimeout(() => {
          btn.textContent = 'Send message'; btn.style.background = ''; btn.disabled = false; submitting = false;
        }, 3000);
      } else {
        btn.disabled = false; submitting = false;
      }
    }
  });

// Fade to the chosen section instead of scrolling through the page
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-scroll') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const target = document.querySelector(a.getAttribute('href') === '#' ? '#top' : a.getAttribute('href'));
    if (!target) return;
    e.preventDefault(); e.stopPropagation();
    closeNav();
    if (a.dataset.reason) { reason.value = a.dataset.reason; showTrip(); }
    const fade = document.getElementById('pageFade');
    fade.classList.add('on');
    setTimeout(() => {
      const top = target.getBoundingClientRect().top + window.scrollY - document.getElementById('nav').offsetHeight;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      history.replaceState(null, '', '#' + target.id);
      requestAnimationFrame(() => fade.classList.remove('on'));
     }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 230);
  }, true);
