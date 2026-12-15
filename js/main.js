/* =========================================================
   Makassar Bakery — public page logic
   Products & posts come from localStorage (shared with admin).
   ========================================================= */
(function () {
  'use strict';

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WA_NUMBER = '6281225002500';
  var CATEGORIES = ['Roti Tawar', 'Roti Manis', 'Pastry', 'Kue Tradisional'];

  var state = {
    products: [],
    posts: [],
    cart: [],
    filter: { cat: 'all', q: '' },
    storageOk: true
  };

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(v) { return window.MBUI.escapeHTML(v); }

  /* ---------- Init ---------- */

  function init() {
    state.storageOk = window.MB.storageAvailable();

    initHeader();
    initReveal();
    initScrollProgress();
    initDemoBanner();
    initProducts();
    initPosts();
    initCart();
    initCounters();
    updateLiveStats();

    var yearEl = $('#footer-year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  /* ---------- Header & nav ---------- */

  function initHeader() {
    var header = $('.site-header');
    var toggle = $('#nav-toggle');
    var nav = $('#main-nav');

    window.addEventListener('scroll', function () {
      header.classList.toggle('scrolled', window.scrollY > 8);
    }, { passive: true });
    header.classList.toggle('scrolled', window.scrollY > 8);

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
      });
      $all('a', nav).forEach(function (a) {
        a.addEventListener('click', function () {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('open')) {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus();
        }
      });
      window.addEventListener('resize', function () {
        if (window.innerWidth > 860 && nav.classList.contains('open')) {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  /* ---------- Scroll progress ---------- */

  function initScrollProgress() {
    var bar = $('#scroll-progress');
    if (!bar) return;
    var ticking = false;
    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.transform = 'scaleX(' + p + ')';
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- Reveal on scroll ---------- */

  function initReveal() {
    var els = $all('[data-reveal]');
    if (REDUCED || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    // Stagger children of grouped sections
    $all('[data-reveal-group]').forEach(function (group) {
      $all('[data-reveal]', group).forEach(function (el, i) {
        if (!el.style.getPropertyValue('--d')) el.style.setProperty('--d', (i % 6) * 70 + 'ms');
      });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Demo banner ---------- */

  function initDemoBanner() {
    var banner = $('#demo-banner');
    if (!banner) return;
    var dismissed = false;
    try { dismissed = window.localStorage.getItem('mb_banner_dismissed') === '1'; } catch (e) { /* ignore */ }
    if (dismissed) { banner.hidden = true; return; }
    var btn = banner.querySelector('button');
    if (btn) btn.addEventListener('click', function () {
      banner.hidden = true;
      try { window.localStorage.setItem('mb_banner_dismissed', '1'); } catch (e) { /* ignore */ }
    });
  }

  /* ---------- Products ---------- */

  function skeletonCards(n) {
    var html = '';
    for (var i = 0; i < n; i++) {
      html += '<div class="skeleton" style="height:340px" aria-hidden="true"></div>';
    }
    return html;
  }

  function productCardHTML(p) {
    var badge = p.badge ? '<span class="badge-terra">' + esc(p.badge) + '</span>' : '';
    var img = p.image || 'assets/img/bun.svg';
    return (
      '<article class="product-card">' +
      '  <div class="product-media">' +
      '    <img src="' + esc(img) + '" alt="Ilustrasi ' + esc(p.name) + '" loading="lazy" width="400" height="300">' +
      badge +
      '  </div>' +
      '  <div class="product-body">' +
      '    <div class="product-meta"><span class="chip">' + esc(p.category || 'Roti') + '</span><span class="product-price">' + esc(window.MB.formatRupiah(p.price)) + '</span></div>' +
      '    <h3>' + esc(p.name) + '</h3>' +
      '    <p class="desc">' + esc(p.desc || '') + '</p>' +
      '    <button type="button" class="btn btn-primary btn-sm" data-add="' + esc(p.id) + '">Tambah ke Keranjang</button>' +
      '  </div>' +
      '</article>'
    );
  }

  function filteredProducts() {
    var f = state.filter;
    var q = f.q.trim().toLowerCase();
    return state.products.filter(function (p) {
      var catOk = f.cat === 'all' || p.category === f.cat;
      var qOk = !q || String(p.name || '').toLowerCase().indexOf(q) !== -1 || String(p.desc || '').toLowerCase().indexOf(q) !== -1;
      return catOk && qOk;
    });
  }

  function renderProducts(mode) {
    var grid = $('#products-grid');
    var countEl = $('#products-count');
    if (!grid) return;

    if (!state.storageOk) {
      grid.innerHTML =
        '<div class="state-card state-error" role="alert">' +
        '  <h3>Penyimpanan browser tidak tersedia</h3>' +
        '  <p>Katalog demo membutuhkan localStorage. Buka situs di jendela normal (bukan mode privat) lalu coba lagi.</p>' +
        '  <button type="button" class="btn btn-outline btn-sm" id="retry-products">Coba Lagi</button>' +
        '</div>';
      var retry = $('#retry-products');
      if (retry) retry.addEventListener('click', function () {
        state.storageOk = window.MB.storageAvailable();
        if (state.storageOk) loadDataAndRender(); else window.MBUI.toast('Masih tidak tersedia. Coba muat ulang halaman.', 'error');
      });
      return;
    }

    if (mode === 'loading') {
      grid.innerHTML = skeletonCards(4);
      grid.setAttribute('aria-busy', 'true');
      setTimeout(loadDataAndRender, 320);
      return;
    }

    grid.removeAttribute('aria-busy');
    var list = filteredProducts();
    if (countEl) {
      countEl.textContent = list.length === 1 ? '1 produk' : list.length + ' produk';
    }

    if (!state.products.length) {
      grid.innerHTML =
        '<div class="state-card">' +
        '  <h3>Belum ada produk</h3>' +
        '  <p>Katalog masih kosong — tambahkan produk lewat <a href="admin.html">dashboard admin</a>.</p>' +
        '</div>';
      return;
    }

    if (!list.length) {
      grid.innerHTML =
        '<div class="state-card">' +
        '  <h3>Tidak ada yang cocok</h3>' +
        '  <p>Coba kata kunci lain atau pilih kategori “Semua”.</p>' +
        '  <button type="button" class="btn btn-outline btn-sm" id="clear-filters">Hapus Filter</button>' +
        '</div>';
      $('#clear-filters').addEventListener('click', function () {
        state.filter = { cat: 'all', q: '' };
        var search = $('#product-search');
        if (search) search.value = '';
        $all('.filter-chip').forEach(function (c) {
          c.setAttribute('aria-pressed', String(c.dataset.cat === 'all'));
        });
        renderProducts();
      });
      return;
    }

    grid.innerHTML = list.map(productCardHTML).join('');
  }

  function initProducts() {
    var grid = $('#products-grid');
    if (!grid) return;
    renderProducts('loading');

    $all('.filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.filter.cat = chip.dataset.cat || 'all';
        $all('.filter-chip').forEach(function (c) {
          c.setAttribute('aria-pressed', String(c === chip));
        });
        renderProducts();
      });
    });

    var search = $('#product-search');
    if (search) {
      var t = null;
      search.addEventListener('input', function () {
        clearTimeout(t);
        t = setTimeout(function () {
          state.filter.q = search.value;
          renderProducts();
        }, 220);
      });
    }

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-add]');
      if (btn) addToCart(btn.dataset.add);
    });
  }

  function loadDataAndRender() {
    try {
      state.products = window.MB.getProducts();
      state.posts = window.MB.getPosts();
      renderProducts();
      renderPosts();
      updateLiveStats();
    } catch (e) {
      window.MBUI.toast('Gagal memuat data demo: ' + (e && e.message), 'error');
      var grid = $('#products-grid');
      if (grid) grid.innerHTML =
        '<div class="state-card state-error" role="alert"><h3>Terjadi kesalahan</h3><p>Data demo tidak dapat dibaca.</p></div>';
    }
  }

  /* ---------- Posts / microblog ---------- */

  function renderPosts() {
    var grid = $('#blog-grid');
    if (!grid) return;

    if (!state.storageOk) {
      grid.innerHTML =
        '<div class="state-card state-error" role="alert">' +
        '  <h3>Penyimpanan browser tidak tersedia</h3>' +
        '  <p>Artikel demo membutuhkan localStorage. Coba buka halaman ini di jendela normal.</p>' +
        '</div>';
      return;
    }

    if (!state.posts.length) {
      grid.innerHTML =
        '<div class="state-card">' +
        '  <h3>Belum ada artikel</h3>' +
        '  <p>Tulis artikel pertama lewat <a href="admin.html">dashboard admin</a>.</p>' +
        '</div>';
      return;
    }

    var posts = state.posts.slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });

    grid.innerHTML = posts.map(function (post) {
      var tags = (post.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('');
      return (
        '<article class="blog-card">' +
        '  <div class="blog-media"><img src="' + esc(post.image || 'assets/img/bun.svg') + '" alt="Ilustrasi artikel ' + esc(post.title) + '" loading="lazy" width="400" height="250"></div>' +
        '  <div class="blog-body">' +
        '    <div class="blog-meta"><span>' + esc(window.MB.formatDate(post.date)) + '</span>' + tags + '</div>' +
        '    <h3>' + esc(post.title) + '</h3>' +
        '    <p class="excerpt">' + esc(post.excerpt || '') + '</p>' +
        '    <button type="button" class="link-more" data-read="' + esc(post.id) + '">Baca selengkapnya <span aria-hidden="true">→</span></button>' +
        '  </div>' +
        '</article>'
      );
    }).join('');
  }

  function initPosts() {
    var grid = $('#blog-grid');
    if (!grid) return;
    grid.innerHTML = '<div class="skeleton" style="height:300px" aria-hidden="true"></div>' +
      '<div class="skeleton" style="height:300px" aria-hidden="true"></div>' +
      '<div class="skeleton" style="height:300px" aria-hidden="true"></div>';
    grid.setAttribute('aria-busy', 'true');

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-read]');
      if (btn) openPost(btn.dataset.read);
    });
  }

  function openPost(id) {
    var post = state.posts.filter(function (p) { return p.id === id; })[0];
    if (!post) { window.MBUI.toast('Artikel tidak ditemukan.', 'error'); return; }
    var paragraphs = String(post.body || '').split(/\n\s*\n/).map(function (p) {
      return '<p>' + esc(p) + '</p>';
    }).join('');
    var tags = (post.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join('');
    window.MBUI.openModal({
      title: post.title,
      body:
        '<div class="article-meta"><span>' + esc(window.MB.formatDate(post.date)) + '</span>' + tags + '</div>' +
        '<div class="article-body">' + (paragraphs || '<p>Artikel ini belum memiliki isi.</p>') + '</div>'
    });
  }

  /* ---------- Cart ---------- */

  function productById(id) {
    return state.products.filter(function (p) { return p.id === id; })[0];
  }

  function cartCount() {
    return state.cart.reduce(function (sum, item) { return sum + (Number(item.qty) || 0); }, 0);
  }

  function cartTotal() {
    return state.cart.reduce(function (sum, item) {
      var p = productById(item.id);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);
  }

  function persistCart() {
    var ok = window.MB.saveCart(state.cart);
    if (!ok) window.MBUI.toast('Keranjang gagal disimpan (localStorage penuh?)', 'error');
    updateCartBadge();
  }

  function addToCart(id) {
    var p = productById(id);
    if (!p) return;
    var existing = state.cart.filter(function (item) { return item.id === id; })[0];
    if (existing) existing.qty += 1;
    else state.cart.push({ id: id, qty: 1 });
    persistCart();
    renderCart();
    window.MBUI.toast(p.name + ' ditambahkan ke keranjang.');
  }

  function updateCartBadge() {
    var badge = $('#cart-count');
    if (!badge) return;
    var n = cartCount();
    badge.hidden = n === 0;
    badge.textContent = String(n);
  }

  function renderCart() {
    var wrap = $('#cart-items');
    var foot = $('#cart-foot');
    if (!wrap) return;

    if (!state.cart.length) {
      wrap.innerHTML =
        '<div class="drawer-empty">' +
        '  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 7h12l-1.2 11a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.8L6 7Z"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></svg>' +
        '  <p><strong>Keranjang masih kosong.</strong><br>Tambahkan roti favoritmu dari katalog.</p>' +
        '</div>';
      foot.hidden = true;
      return;
    }

    foot.hidden = false;
    wrap.innerHTML = state.cart.map(function (item) {
      var p = productById(item.id);
      if (!p) return '';
      return (
        '<div class="cart-item">' +
        '  <img src="' + esc(p.image || 'assets/img/bun.svg') + '" alt="" width="64" height="64">' +
        '  <div>' +
        '    <div class="ci-name">' + esc(p.name) + '</div>' +
        '    <div class="ci-price">' + esc(window.MB.formatRupiah(p.price)) + ' / pcs</div>' +
        '    <div class="qty-stepper">' +
        '      <button type="button" data-dec="' + esc(item.id) + '" aria-label="Kurangi jumlah ' + esc(p.name) + '">&minus;</button>' +
        '      <span class="qty">' + item.qty + '</span>' +
        '      <button type="button" data-inc="' + esc(item.id) + '" aria-label="Tambah jumlah ' + esc(p.name) + '">+</button>' +
        '    </div>' +
        '  </div>' +
        '  <button type="button" class="ci-remove" data-rm="' + esc(item.id) + '">Hapus</button>' +
        '</div>'
      );
    }).join('');

    $('#cart-total').textContent = window.MB.formatRupiah(cartTotal());
  }

  function initCart() {
    state.cart = state.storageOk ? window.MB.getCart() : [];
    var root = $('#cart-root');
    if (!root) return;

    function openDrawer() {
      renderCart();
      root.classList.add('open');
      root.setAttribute('aria-hidden', 'false');
      $('#cart-close').focus();
      document.body.classList.add('modal-open');
    }
    function closeDrawer() {
      root.classList.remove('open');
      root.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('modal-open');
      var opener = $('#cart-open');
      if (opener) opener.focus();
    }

    $('#cart-open').addEventListener('click', openDrawer);
    $('#cart-close').addEventListener('click', closeDrawer);
    root.querySelector('.drawer-backdrop').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && root.classList.contains('open')) closeDrawer();
    });
    $('#cart-empty-btn').addEventListener('click', function () {
      state.cart = [];
      persistCart();
      renderCart();
    });
    $('#checkout-btn').addEventListener('click', checkoutWhatsApp);

    $('#cart-items').addEventListener('click', function (e) {
      var inc = e.target.closest('[data-inc]');
      var dec = e.target.closest('[data-dec]');
      var rm = e.target.closest('[data-rm]');
      if (inc) {
        var a = state.cart.filter(function (i) { return i.id === inc.dataset.inc; })[0];
        if (a) a.qty += 1;
        persistCart(); renderCart();
      } else if (dec) {
        var b = state.cart.filter(function (i) { return i.id === dec.dataset.dec; })[0];
        if (b) {
          b.qty -= 1;
          if (b.qty <= 0) state.cart = state.cart.filter(function (i) { return i !== b; });
        }
        persistCart(); renderCart();
      } else if (rm) {
        state.cart = state.cart.filter(function (i) { return i.id !== rm.dataset.rm; });
        persistCart(); renderCart();
        window.MBUI.toast('Item dihapus dari keranjang.', 'info');
      }
    });

    updateCartBadge();
    renderCart();
  }

  function checkoutWhatsApp() {
    if (!state.cart.length) return;
    var lines = state.cart.map(function (item) {
      var p = productById(item.id);
      if (!p) return '';
      return '\u2022 ' + item.qty + 'x ' + p.name + ' \u2014 ' + window.MB.formatRupiah(p.price * item.qty);
    }).filter(Boolean);
    if (!lines.length) {
      window.MBUI.toast('Isi keranjang tidak valid — hapus item lalu coba lagi.', 'error');
      return;
    }
    var text =
      'Halo Makassar Bakery! Saya ingin pesan:\n' + lines.join('\n') +
      '\n\nTotal: ' + window.MB.formatRupiah(cartTotal()) +
      '\n\nNama:\nAlamat:\nCatatan:';
    var url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(text);
    var win = window.open(url, '_blank', 'noopener');
    if (!win) window.MBUI.toast('Popup diblokir browser. Izinkan popup lalu coba lagi.', 'info');
  }

  /* ---------- Live stats & counters ---------- */

  function updateLiveStats() {
    $all('[data-live-product-count]').forEach(function (el) {
      el.textContent = String(state.products.length);
    });
  }

  function initCounters() {
    var els = $all('[data-count-to]');
    if (!els.length) return;
    if (REDUCED || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.textContent = el.dataset.countTo; });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        var el = entry.target;
        var target = Number(el.dataset.countTo) || 0;
        var start = null;
        var dur = 900;
        function step(ts) {
          if (!start) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = String(Math.round(target * eased));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.4 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Boot ---------- */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
