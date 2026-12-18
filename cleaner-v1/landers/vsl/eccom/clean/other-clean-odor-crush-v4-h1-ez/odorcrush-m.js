
(function () {
  'use strict';

  var CONFIG = {
    exclusiveFaq: true,        
    galleryAutoplay: 0         
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(function () {
    initGallery();
    initAccordions();
    initVideos();
    initStickyCta();
  });

  function initGallery() {
    var galleries = $$('.hero-gallery');
    if (!galleries.length) return;

    // Данные берём из миниатюр первой галереи
    var thumbs0 = $$('.gallery-thumbs button', galleries[0]);
    var count = thumbs0.length;
    if (!count) return;

    var slides = thumbs0.map(function (btn, i) {
      var pic = $('picture', btn), img = $('img', btn);
      function srcset(type) {
        var s = pic && $('source[type="' + type + '"]', pic);
        return s ? s.getAttribute('srcset') : null;
      }
      var label = (btn.getAttribute('aria-label') || '').replace(/^Show\s+/i, '');
      return {
        avif: srcset('image/avif'),
        webp: srcset('image/webp'),
        src: img ? img.getAttribute('src') : '',
        alt: i === 0 ? ($('.gallery-stage img', galleries[0]) || {}).alt || label : label
      };
    });

    var current = 0, timer = null;

    function render() {
      var s = slides[current];
      galleries.forEach(function (g) {
        var stage = $('.gallery-stage', g);
        var pic = $('picture', stage), img = $('img', stage);
        if (pic) {
          var a = $('source[type="image/avif"]', pic), w = $('source[type="image/webp"]', pic);
          if (a && s.avif) a.setAttribute('srcset', s.avif);
          if (w && s.webp) w.setAttribute('srcset', s.webp);
        }
        if (img) { img.src = s.src; img.alt = s.alt; }
        $$('.gallery-thumbs button', g).forEach(function (b, i) {
          b.setAttribute('aria-pressed', String(i === current));
        });
      });
    }

    function go(i) {
      current = (i + count) % count;
      render();
    }
    function restart() {
      if (timer) clearInterval(timer);
      if (CONFIG.galleryAutoplay > 0) {
        timer = setInterval(function () { go(current + 1); }, CONFIG.galleryAutoplay);
      }
    }

    galleries.forEach(function (g) {
      $$('.gallery-thumbs button', g).forEach(function (b, i) {
        b.addEventListener('click', function () { go(i); restart(); });
      });
      var l = $('.gallery-arrow--left', g), r = $('.gallery-arrow--right', g);
      if (l) l.addEventListener('click', function () { go(current - 1); restart(); });
      if (r) r.addEventListener('click', function () { go(current + 1); restart(); });

      // свайп на мобильных
      var stage = $('.gallery-stage', g), x0 = null, y0 = null;
      if (stage) {
        stage.addEventListener('touchstart', function (e) {
          x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
        }, { passive: true });
        stage.addEventListener('touchend', function (e) {
          if (x0 === null) return;
          var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { go(current + (dx < 0 ? 1 : -1)); restart(); }
          x0 = y0 = null;
        }, { passive: true });
      }
      g.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { go(current - 1); restart(); }
        if (e.key === 'ArrowRight') { go(current + 1); restart(); }
      });
    });

    slides.forEach(function (s) { var im = new Image(); im.src = s.src; });
    restart();
  }

  function initAccordions() {
    $$('.accordion-list').forEach(function (list) {
      var items = $$('details', list);
      items.forEach(function (d) {
        var sum = $('summary', d), icon = sum && $('b', sum);
        function sync() { if (icon) icon.textContent = d.open ? '−' : '+'; }
        sync();
        d.addEventListener('toggle', function () {
          sync();
          if (CONFIG.exclusiveFaq && d.open) {
            items.forEach(function (o) { if (o !== d && o.open) o.open = false; });
          }
        });
      });
    });
  }

  function initVideos() {
    var videos = $$('video');
    if (!videos.length) return;

    videos.forEach(function (v) {
      v.muted = true; v.defaultMuted = true; v.loop = true;
      v.setAttribute('playsinline', '');
      // источники с data-src (если src не проставлен)
      $$('source[data-src]', v).forEach(function (s) {
        if (!s.getAttribute('src')) s.setAttribute('src', s.getAttribute('data-src'));
      });
    });

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!('IntersectionObserver' in window)) {
      if (!reduce) videos.forEach(function (v) { v.play().catch(function () {}); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting && !reduce) {
          if (v.preload === 'none') v.preload = 'auto';
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } else {
          v.pause();
        }
      });
    }, { threshold: 0.25, rootMargin: '100px 0px' });

    videos.forEach(function (v) { io.observe(v); });
  }

  function initStickyCta() {
    var bar = $('.mobile-sticky-cta');
    var hero = $('.hero-offer .primary-cta') || $('.hero-section');
    if (!bar || !hero) return;

    function set(show) {
      bar.classList.toggle('is-visible', show);
      bar.setAttribute('data-visible', String(show));
      bar.setAttribute('aria-hidden', String(!show));
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        var e = entries[0];
        set(!e.isIntersecting && e.boundingClientRect.top < 0);
      });
      io.observe(hero);
    } else {
      window.addEventListener('scroll', function () {
        set(hero.getBoundingClientRect().bottom < 0);
      }, { passive: true });
    }
    set(false);
  }
})();