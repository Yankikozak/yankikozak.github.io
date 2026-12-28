// Mobile menu toggle
const toggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

if (toggle && navLinks) {
  toggle.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target) && !navLinks.contains(e.target)) {
      navLinks.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });
}

// Subtle reveal on scroll
const revealTargets = document.querySelectorAll(
  '.about-card, .stat, .timeline-item, .project-card, .skill-card, .cert-card, .contact-card'
);

revealTargets.forEach((el) => el.classList.add('reveal'));

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealTargets.forEach((el) => observer.observe(el));

// Open project details panel when jumping to screenshots
document.querySelectorAll('[data-open-details]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const target = document.getElementById(link.getAttribute('data-open-details'));
    if (!target) return;
    e.preventDefault();
    target.open = true;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});

// Lightbox: click screenshots to enlarge
const shotImages = Array.from(document.querySelectorAll('.shot-card img'));

if (shotImages.length) {
  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.hidden = true;
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', 'Ekran görüntüsü büyük görünüm');
  lightbox.innerHTML =
    '<div class="lightbox-backdrop" data-lb-close></div>' +
    '<div class="lightbox-dialog">' +
      '<div class="lightbox-top">' +
        '<span class="lightbox-caption" id="lbCaption"></span>' +
        '<div class="lightbox-controls">' +
          '<button type="button" class="lightbox-btn" data-lb-zoom>Yakınlaştır</button>' +
          '<button type="button" class="lightbox-btn lightbox-close" data-lb-close aria-label="Kapat">&times;</button>' +
        '</div>' +
      '</div>' +
      '<div class="lightbox-stage" id="lbStage">' +
        '<img class="lightbox-img" id="lbImg" src="" alt="">' +
      '</div>' +
      '<div class="lightbox-nav">' +
        '<button type="button" class="lightbox-btn" data-lb-prev>&larr; Önceki</button>' +
        '<span class="lightbox-counter" id="lbCounter"></span>' +
        '<button type="button" class="lightbox-btn" data-lb-next>Sonraki &rarr;</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(lightbox);

  const lbImg = lightbox.querySelector('#lbImg');
  const lbCaption = lightbox.querySelector('#lbCaption');
  const lbCounter = lightbox.querySelector('#lbCounter');
  const lbStage = lightbox.querySelector('#lbStage');
  const lbZoomBtn = lightbox.querySelector('[data-lb-zoom]');
  const lbCloseBtn = lightbox.querySelector('.lightbox-close');
  let currentIndex = 0;
  let lastTrigger = null;

  shotImages.forEach((img, idx) => {
    const cap = img.parentElement.querySelector('figcaption');
    if (cap && !cap.querySelector('.shot-hint')) {
      const hint = document.createElement('span');
      hint.className = 'shot-hint';
      hint.textContent = 'Büyüt';
      cap.appendChild(hint);
    }
    img.classList.add('zoomable');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', (img.alt || 'Ekran görüntüsü') + ' - büyütmek için tıkla');
    img.addEventListener('click', () => openLightbox(idx, img));
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(idx, img);
      }
    });
  });

  function setZoom(on) {
    lightbox.classList.toggle('zoomed', on);
    lbZoomBtn.textContent = on ? 'Sığdır' : 'Yakınlaştır';
    lbZoomBtn.setAttribute('aria-pressed', String(on));
    if (on) {
      lbImg.style.width = (lbImg.naturalWidth || 1440) + 'px';
    } else {
      lbImg.style.width = '';
      lbStage.scrollTop = 0;
      lbStage.scrollLeft = 0;
    }
  }

  function showImage(index) {
    currentIndex = (index + shotImages.length) % shotImages.length;
    const src = shotImages[currentIndex];
    lbImg.src = src.currentSrc || src.src;
    lbImg.alt = src.alt || '';
    lbImg.onload = () => {
      if (lightbox.classList.contains('zoomed')) {
        lbImg.style.width = (lbImg.naturalWidth || 1440) + 'px';
      }
    };
    const cap = src.parentElement.querySelector('figcaption');
    lbCaption.textContent = cap ? cap.childNodes[0].textContent.trim() : (src.alt || '');
    lbCounter.textContent = (currentIndex + 1) + ' / ' + shotImages.length;
  }

  function openLightbox(index, trigger) {
    lastTrigger = trigger || null;
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    setZoom(false);
    showImage(index);
    lbCloseBtn.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.classList.remove('lightbox-open');
    lbImg.src = '';
    if (lastTrigger) lastTrigger.focus();
  }

  lightbox.querySelectorAll('[data-lb-close]').forEach((el) => el.addEventListener('click', closeLightbox));
  lightbox.querySelector('[data-lb-prev]').addEventListener('click', () => showImage(currentIndex - 1));
  lightbox.querySelector('[data-lb-next]').addEventListener('click', () => showImage(currentIndex + 1));
  lbZoomBtn.addEventListener('click', () => setZoom(!lightbox.classList.contains('zoomed')));
  lbImg.addEventListener('click', () => setZoom(!lightbox.classList.contains('zoomed')));

  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') showImage(currentIndex - 1);
    if (e.key === 'ArrowRight') showImage(currentIndex + 1);
  });

  // Touch swipe left/right to move between screenshots (when not zoomed)
  let touchStartX = 0;
  lbStage.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  lbStage.addEventListener('touchend', (e) => {
    if (lightbox.classList.contains('zoomed')) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 50) showImage(currentIndex + (dx < 0 ? 1 : -1));
  }, { passive: true });
}
