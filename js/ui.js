/* =========================================================
   Makassar Bakery — reusable UI components
   Toasts, modals, confirm dialogs, helpers.
   Used by both the public site (main.js) and admin (admin.js).
   ========================================================= */
(function (window) {
  'use strict';

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- Toasts ---------- */

  var toastRoot = null;

  function ensureToastRoot() {
    if (toastRoot && document.body.contains(toastRoot)) return toastRoot;
    toastRoot = document.getElementById('toast-root');
    if (!toastRoot) {
      toastRoot = document.createElement('div');
      toastRoot.id = 'toast-root';
      toastRoot.className = 'toast-root';
      toastRoot.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastRoot);
    }
    return toastRoot;
  }

  function toast(message, type) {
    type = type || 'success';
    var root = ensureToastRoot();
    var el = document.createElement('div');
    el.className = 'toast toast-' + type;
    el.setAttribute('role', 'status');
    var icon = type === 'error' ? '!' : (type === 'info' ? 'i' : '\u2713');
    el.innerHTML = '<span class="toast-icon" aria-hidden="true">' + icon + '</span><span class="toast-msg"></span>';
    el.querySelector('.toast-msg').textContent = String(message);
    root.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 350);
    }, 3400);
    return el;
  }

  /* ---------- Modals ---------- */

  var modalSeq = 0;
  var lastFocused = null;

  function openModal(options) {
    options = options || {};
    closeModal();
    lastFocused = document.activeElement;
    modalSeq += 1;
    var id = 'mb-modal-' + modalSeq;

    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.dataset.modalId = id;
    overlay.innerHTML =
      '<div class="modal' + (options.size === 'sm' ? ' modal-sm' : '') + '" role="dialog" aria-modal="true" aria-labelledby="' + id + '-title">' +
      '  <div class="modal-header">' +
      '    <h2 class="modal-title" id="' + id + '-title"></h2>' +
      '    <button type="button" class="modal-close" aria-label="Tutup dialog">&times;</button>' +
      '  </div>' +
      '  <div class="modal-body"></div>' +
      '  <div class="modal-footer"></div>' +
      '</div>';

    overlay.querySelector('.modal-title').textContent = options.title || '';
    overlay.querySelector('.modal-body').innerHTML = options.body || '';
    if (options.footer) overlay.querySelector('.modal-footer').innerHTML = options.footer;

    document.body.appendChild(overlay);
    document.body.classList.add('modal-open');

    overlay.querySelector('.modal-close').addEventListener('click', closeModal);
    overlay.addEventListener('mousedown', function (e) {
      if (e.target === overlay) closeModal();
    });

    function onKey(e) {
      if (e.key === 'Escape') closeModal();
    }
    document.addEventListener('keydown', onKey);
    overlay._onKey = onKey;

    var focusTarget = overlay.querySelector('[data-autofocus]') || overlay.querySelector('.modal-close');
    if (focusTarget) focusTarget.focus();

    return overlay;
  }

  function closeModal() {
    var overlay = document.querySelector('.modal-overlay');
    if (!overlay) return;
    document.removeEventListener('keydown', overlay._onKey);
    overlay.remove();
    document.body.classList.remove('modal-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      try { lastFocused.focus(); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- Confirm dialog (Promise<boolean>) ---------- */

  function confirmDialog(options) {
    options = options || {};
    return new Promise(function (resolve) {
      var overlay = openModal({
        title: options.title || 'Konfirmasi',
        size: 'sm',
        body: '<p class="confirm-text"></p>'
      });
      overlay.querySelector('.confirm-text').textContent = options.message || 'Lanjutkan tindakan ini?';
      var footer = overlay.querySelector('.modal-footer');
      footer.innerHTML =
        '<button type="button" class="btn btn-ghost" data-cf-cancel>Batal</button>' +
        '<button type="button" class="btn btn-danger" data-cf-ok></button>';
      footer.querySelector('[data-cf-ok]').textContent = options.confirmLabel || 'Hapus';

      function done(value) {
        closeModal();
        resolve(value);
      }
      footer.querySelector('[data-cf-cancel]').addEventListener('click', function () { done(false); });
      footer.querySelector('[data-cf-ok]').addEventListener('click', function () { done(true); });
      footer.querySelector('[data-cf-ok]').setAttribute('data-autofocus', '');
      footer.querySelector('[data-cf-ok]').focus();
    });
  }

  window.MBUI = {
    escapeHTML: escapeHTML,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal,
    confirmDialog: confirmDialog
  };
})(window);
