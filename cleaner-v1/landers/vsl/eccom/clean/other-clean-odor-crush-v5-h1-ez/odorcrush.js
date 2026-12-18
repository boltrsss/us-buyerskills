
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  ready(initLegalDialogs);

  function initLegalDialogs() {
    var all = $$('dialog.legal-dialog');
    var buttons = $$('.site-footer nav[aria-label="Legal information"] button');
    if (!all.length || !buttons.length) return;

    function typeOf(text) {
      text = (text || '').toLowerCase();
      if (text.indexOf('contact') > -1) return 'contact';
      if (text.indexOf('terms') > -1) return 'terms';
      if (text.indexOf('privacy') > -1) return 'privacy';
      return null;
    }
    function weight(d) {           
      var body = $('.legal-dialog__body', d);
      return body ? body.textContent.replace(/\s+/g, ' ').trim().length : 0;
    }

    var best = {};
    all.forEach(function (d) {
      d.removeAttribute('open');      
      var type = typeOf(($('h2', d) || {}).textContent);
      if (!type) { d.parentNode.removeChild(d); return; }
      if (!best[type]) { best[type] = d; return; }
      if (weight(d) > weight(best[type])) {
        best[type].parentNode.removeChild(best[type]);
        best[type] = d;
      } else {
        d.parentNode.removeChild(d);
      }
    });

    var n = 0;
    Object.keys(best).forEach(function (type) {
      var d = best[type], h = $('h2', d), id = 'legal-popup-title-' + type + '-' + (++n);
      if (h) { h.id = id; d.setAttribute('aria-labelledby', id); }
    });

    function closeDialog(d) {
      if (d.open) { d.close ? d.close() : d.removeAttribute('open'); }
      document.documentElement.style.overflow = '';
    }
    function closeAll() {
      Object.keys(best).forEach(function (k) { closeDialog(best[k]); });
    }
    function open(type) {
      var d = best[type];
      if (!d) return;
      closeAll();
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
      var body = $('.legal-dialog__body', d);
      if (body) body.scrollTop = 0;
      document.documentElement.style.overflow = 'hidden';
    }

    Object.keys(best).forEach(function (type) {
      var d = best[type];
      $$('button', d).forEach(function (b) {
        b.addEventListener('click', function () { closeDialog(d); });
      });
      d.addEventListener('click', function (e) {
        var panel = $('.legal-dialog__panel', d);
        if (!panel) { if (e.target === d) closeDialog(d); return; }
        var r = panel.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
          closeDialog(d);
        }
      });
      d.addEventListener('close', function () { document.documentElement.style.overflow = ''; });
    });

    buttons.forEach(function (b) {
      var type = typeOf(b.textContent);
      if (!type) return;
      b.addEventListener('click', function () { open(type); });
    });
  }
})();