/* =========================================================
   Makassar Bakery — Admin dashboard logic (DEMO ONLY)
   Auth is a localStorage/sessionStorage flag for demonstration.
   This is NOT production-secure authentication.
   All data lives in localStorage via js/data.js.
   ========================================================= */
(function () {
  'use strict';

  var DEMO_CRED = { user: 'admin', pass: 'bakery25' };
  var SESSION_KEY = 'mb_admin_session';

  var state = {
    products: [],
    posts: [],
    productFilter: { q: '', cat: 'all' }
  };

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function esc(v) { return window.MBUI.escapeHTML(v); }
  function toast(msg, type) { return window.MBUI.toast(msg, type); }
  function log(action, detail) { window.MB.logChange(action, detail); }

  /* ---------- Session (demo only) ---------- */

  function isAuthed() {
    try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
  }

  function setAuthed(on) {
    try {
      if (on) sessionStorage.setItem(SESSION_KEY, '1');
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (e) { /* ignore */ }
  }

  function showLogin() {
    $('#login-view').hidden = false;
    $('#admin-view').hidden = true;
    var u = $('#login-user');
    if (u) u.focus();
  }

  function showAdmin() {
    $('#login-view').hidden = true;
    $('#admin-view').hidden = false;
    refreshAll();
  }

  function initLogin() {
    var form = $('#login-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var user = $('#login-user').value.trim();
      var pass = $('#login-pass').value;
      var errBox = $('#login-error');
      if (user === DEMO_CRED.user && pass === DEMO_CRED.pass) {
        errBox.classList.remove('show');
        setAuthed(true);
        toast('Selamat datang di dashboard demo, admin!');
        showAdmin();
      } else {
        errBox.classList.add('show');
        $('#login-pass').focus();
      }
    });
    $('#warn-dismiss').addEventListener('click', function () {
      $('#warn-banner').hidden = true;
    });
  }

  /* ---------- View router ---------- */

  function setView(name) {
    $all('.view').forEach(function (v) { v.classList.remove('active'); });
    var target = $('#view-' + name);
    if (target) target.classList.add('active');
    $all('.sidebar nav button').forEach(function (b) {
      b.setAttribute('aria-current', String(b.dataset.view === name));
    });
    closeSidebar();
  }

  function initRouter() {
    $all('.sidebar nav button').forEach(function (btn) {
      btn.addEventListener('click', function () { setView(btn.dataset.view); });
    });
    $all('[data-goto]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setView(btn.dataset.goto);
        var openNew = btn.dataset.openNew;
        if (openNew === 'product') openProductModal(null);
        if (openNew === 'post') openPostModal(null);
      });
    });
    $('#logout-btn').addEventListener('click', function () {
      window.MBUI.confirmDialog({
        title: 'Keluar?',
        message: 'Sesi admin demo akan diakhiri (data produk dan artikel tetap tersimpan).',
        confirmLabel: 'Keluar'
      }).then(function (ok) {
        if (!ok) return;
        setAuthed(false);
        showLogin();
        toast('Anda telah keluar dari sesi demo.', 'info');
      });
    });

    // Mobile sidebar
    var sidebar = $('#sidebar');
    $('#menu-toggle').addEventListener('click', function () {
      sidebar.classList.toggle('open');
      $('#menu-backdrop').classList.toggle('show', sidebar.classList.contains('open'));
      this.setAttribute('aria-expanded', String(sidebar.classList.contains('open')));
    });
    $('#menu-backdrop').addEventListener('click', closeSidebar);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSidebar();
    });
  }

  function closeSidebar() {
    var sidebar = $('#sidebar');
    if (!sidebar) return;
    sidebar.classList.remove('open');
    $('#menu-backdrop').classList.remove('show');
    var t = $('#menu-toggle');
    if (t) t.setAttribute('aria-expanded', 'false');
  }

  /* ---------- Dashboard ---------- */

  function renderDashboard() {
    var cats = {};
    state.products.forEach(function (p) { cats[p.category || 'Lainnya'] = true; });
    $('#stat-products').textContent = String(state.products.length);
    $('#stat-posts').textContent = String(state.posts.length);
    $('#stat-cats').textContent = String(Object.keys(cats).length);

    var meta = window.MB.getMeta();
    $('#stat-updated').textContent = meta.lastUpdated
      ? new Date(meta.lastUpdated).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
      : 'Belum ada';

    var list = $('#activity-list');
    var changes = meta.changes || [];
    if (!changes.length) {
      list.innerHTML = '<li><span>Belum ada aktivitas — semua data masih contoh awal.</span></li>';
      return;
    }
    list.innerHTML = changes.map(function (c) {
      var t = new Date(c.t).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      return '<li><span>' + esc(c.action) + (c.detail ? ' — <strong>' + esc(c.detail) + '</strong>' : '') + '</span><span class="t">' + esc(t) + '</span></li>';
    }).join('');
  }

  /* ---------- Shared rendering states ---------- */

  function stateBox(title, message, kind, actionHTML) {
    return (
      '<div class="state-box' + (kind === 'error' ? ' state-error' : '') + '" ' + (kind === 'error' ? 'role="alert"' : '') + '>' +
      '  <h3>' + esc(title) + '</h3>' +
      '  <p>' + esc(message) + '</p>' + (actionHTML || '') +
      '</div>'
    );
  }

  /* ---------- Products CRUD ---------- */

  function renderProducts() {
    var wrap = $('#products-table-wrap');
    var stateEl = $('#products-state');
    if (!wrap || !stateEl) return;

    if (!window.MB.storageAvailable()) {
      wrap.hidden = true;
      stateEl.innerHTML = stateBox('Penyimpanan tidak tersedia', 'Aktifkan localStorage untuk mengelola produk.', 'error');
      return;
    }

    var q = state.productFilter.q.toLowerCase();
    var cat = state.productFilter.cat;
    var list = state.products.filter(function (p) {
      var qOk = !q || String(p.name || '').toLowerCase().indexOf(q) !== -1;
      var cOk = cat === 'all' || p.category === cat;
      return qOk && cOk;
    });

    if (!state.products.length) {
      wrap.hidden = true;
      stateEl.innerHTML = stateBox('Belum ada produk', 'Tambahkan produk pertama untuk mengisi katalog publik.',
        '', '<button type="button" class="btn btn-primary btn-sm" id="empty-add-product">+ Tambah Produk</button>');
      $('#empty-add-product').addEventListener('click', function () { openProductModal(null); });
      return;
    }

    if (!list.length) {
      wrap.hidden = true;
      stateEl.innerHTML = stateBox('Tidak ada hasil', 'Tidak ada produk yang cocok dengan filter saat ini.', '');
      return;
    }

    stateEl.innerHTML = '';
    wrap.hidden = false;
    $('#products-tbody').innerHTML = list.map(function (p) {
      return (
        '<tr data-id="' + esc(p.id) + '">' +
        '  <td><img class="prod-thumb" src="' + esc(p.image || 'assets/img/bun.svg') + '" alt="Ilustrasi ' + esc(p.name) + '" width="52" height="44"></td>' +
        '  <td><div class="prod-name">' + esc(p.name) + '</div><div class="prod-desc">' + esc(p.desc || '') + '</div></td>' +
        '  <td><span class="chip">' + esc(p.category || '—') + '</span></td>' +
        '  <td>' + esc(window.MB.formatRupiah(p.price)) + '</td>' +
        '  <td>' + (p.badge ? '<span class="badge-terra">' + esc(p.badge) + '</span>' : '<span style="color:var(--muted)">—</span>') + '</td>' +
        '  <td><div class="row-actions">' +
        '    <button type="button" class="btn btn-ghost btn-sm" data-edit="' + esc(p.id) + '">Edit</button>' +
        '    <button type="button" class="btn btn-danger btn-sm" data-del="' + esc(p.id) + '">Hapus</button>' +
        '  </div></td>' +
        '</tr>'
      );
    }).join('');
  }

  function initProductsCRUD() {
    $('#add-product-btn').addEventListener('click', function () { openProductModal(null); });

    var search = $('#product-search');
    var timer = null;
    search.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.productFilter.q = search.value;
        renderProducts();
      }, 200);
    });
    $('#product-cat-filter').addEventListener('change', function () {
      state.productFilter.cat = this.value;
      renderProducts();
    });

    $('#products-tbody').addEventListener('click', function (e) {
      var edit = e.target.closest('[data-edit]');
      var del = e.target.closest('[data-del]');
      if (edit) {
        var p = state.products.filter(function (x) { return x.id === edit.dataset.edit; })[0];
        if (p) openProductModal(p);
      } else if (del) {
        deleteProduct(del.dataset.del);
      }
    });
  }

  function productFormHTML(p) {
    var images = ['loaf', 'toast', 'bun', 'chocbun', 'croissant', 'baguette', 'donut', 'roll', 'cake']
      .map(function (n) {
        var path = 'assets/img/' + n + '.svg';
        return '<option value="' + path + '"' + (p && p.image === path ? ' selected' : '') + '>' + n + '.svg</option>';
      }).join('');
    var imgIsCustom = p && p.image && p.image.indexOf('assets/img/') !== 0;
    var cats = ['Roti Tawar', 'Roti Manis', 'Pastry', 'Kue Tradisional'];
    var catOptions = cats.map(function (c) {
      return '<option value="' + c + '"' + (p && p.category === c ? ' selected' : '') + '>' + c + '</option>';
    }).join('');
    var badges = ['', 'Baru', 'Terlaris', 'Favorit', 'Promo'];
    var badgeOptions = badges.map(function (b) {
      return '<option value="' + b + '"' + (p && (p.badge || '') === b ? ' selected' : '') + '>' + (b || 'Tanpa badge') + '</option>';
    }).join('');

    return (
      '<form id="product-form" novalidate>' +
      '  <div class="field"><label for="pf-name">Nama produk <span class="req">*</span></label>' +
      '    <input id="pf-name" type="text" maxlength="80" value="' + esc(p ? p.name : '') + '">' +
      '    <p class="field-error" id="pf-name-err">Nama minimal 3 karakter.</p></div>' +
      '  <div class="field-row">' +
      '    <div class="field"><label for="pf-cat">Kategori <span class="req">*</span></label>' +
      '      <select id="pf-cat">' + catOptions + '</select></div>' +
      '    <div class="field"><label for="pf-price">Harga (Rp) <span class="req">*</span></label>' +
      '      <input id="pf-price" type="number" min="0" step="500" value="' + (p ? Number(p.price) || 0 : 25000) + '">' +
      '      <p class="field-error" id="pf-price-err">Harga harus angka 0 atau lebih.</p></div>' +
      '  </div>' +
      '  <div class="field"><label for="pf-desc">Deskripsi singkat</label>' +
      '    <textarea id="pf-desc" maxlength="220">' + esc(p ? p.desc : '') + '</textarea></div>' +
      '  <div class="field-row">' +
      '    <div class="field"><label for="pf-image">Ilustrasi produk</label>' +
      '      <select id="pf-image">' + images + '<option value="custom"' + (imgIsCustom ? ' selected' : '') + '>URL kustom…</option></select></div>' +
      '    <div class="field"><label for="pf-badge">Badge</label>' +
      '      <select id="pf-badge">' + badgeOptions + '</select></div>' +
      '  </div>' +
      '  <div class="field" id="pf-custom-wrap" style="display:none"><label for="pf-image-url">URL gambar kustom</label>' +
      '    <input id="pf-image-url" type="text" placeholder="https://… atau assets/img/…"></div>' +
      '</form>'
    );
  }

  function openProductModal(p) {
    var isNew = !p;
    var imgIsCustom = p && p.image && String(p.image).indexOf('assets/img/') !== 0;
    var overlay = window.MBUI.openModal({
      title: isNew ? 'Tambah Produk' : 'Edit Produk',
      body: productFormHTML(p),
      footer:
        '<button type="button" class="btn btn-ghost" data-cancel>Batal</button>' +
        '<button type="button" class="btn btn-primary" data-save>' + (isNew ? 'Tambah' : 'Simpan') + '</button>'
    });

    var form = overlay.querySelector('#product-form');
    var imgSel = overlay.querySelector('#pf-image');
    var customWrap = overlay.querySelector('#pf-custom-wrap');

    function syncCustom() {
      customWrap.style.display = imgSel.value === 'custom' ? '' : 'none';
    }
    imgSel.addEventListener('change', syncCustom);
    syncCustom();
    if (imgIsCustom && p) overlay.querySelector('#pf-image-url').value = p.image;

    overlay.querySelector('[data-cancel]').addEventListener('click', window.MBUI.closeModal);
    overlay.querySelector('[data-save]').addEventListener('click', function () {
      var name = overlay.querySelector('#pf-name').value.trim();
      var price = Number(overlay.querySelector('#pf-price').value);
      var desc = overlay.querySelector('#pf-desc').value.trim();
      var cat = overlay.querySelector('#pf-cat').value;
      var badge = overlay.querySelector('#pf-badge').value;
      var image = imgSel.value === 'custom'
        ? overlay.querySelector('#pf-image-url').value.trim()
        : imgSel.value;

      var valid = true;
      function mark(id, ok) {
        var input = overlay.querySelector(id);
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
        overlay.querySelector(id + '-err').classList.toggle('show', !ok);
        if (!ok) valid = false;
      }
      mark('#pf-name', name.length >= 3);
      mark('#pf-price', price >= 0 && String(price) !== 'NaN' && overlay.querySelector('#pf-price').value !== '');

      if (!valid) { toast('Periksa kembali form — ada isian yang belum benar.', 'error'); return; }

      var list = state.products.slice();
      if (isNew) {
        list.push({ id: window.MB.uid('prod'), name: name, category: cat, price: price, badge: badge, image: image || 'assets/img/bun.svg', desc: desc });
      } else {
        list = list.map(function (x) {
          return x.id === p.id
            ? { id: x.id, name: name, category: cat, price: price, badge: badge, image: image || 'assets/img/bun.svg', desc: desc }
            : x;
        });
      }

      if (window.MB.saveProducts(list)) {
        state.products = list;
        log(isNew ? 'Menambah produk' : 'Mengubah produk', name);
        window.MBUI.closeModal();
        refreshAll();
        toast(isNew ? 'Produk “' + name + '” ditambahkan.' : 'Perubahan “' + name + '” disimpan.');
      } else {
        toast('Gagal menyimpan — localStorage tidak tersedia atau penuh.', 'error');
      }
    });

    overlay.querySelector('#pf-name').focus();
  }

  function deleteProduct(id) {
    var p = state.products.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    window.MBUI.confirmDialog({
      title: 'Hapus produk?',
      message: '“' + p.name + '” akan dihapus dari katalog publik. Tindakan ini tidak bisa dibatalkan (kecuali reset data).',
      confirmLabel: 'Hapus Produk'
    }).then(function (ok) {
      if (!ok) return;
      var list = state.products.filter(function (x) { return x.id !== id; });
      if (window.MB.saveProducts(list)) {
        state.products = list;
        log('Menghapus produk', p.name);
        refreshAll();
        toast('Produk “' + p.name + '” dihapus.', 'info');
      } else {
        toast('Gagal menghapus — penyimpanan tidak tersedia.', 'error');
      }
    });
  }

  /* ---------- Posts CRUD ---------- */

  function renderPosts() {
    var list = $('#posts-list');
    var stateEl = $('#posts-state');
    if (!list || !stateEl) return;

    if (!window.MB.storageAvailable()) {
      list.innerHTML = '';
      stateEl.innerHTML = stateBox('Penyimpanan tidak tersedia', 'Aktifkan localStorage untuk mengelola artikel.', 'error');
      return;
    }

    if (!state.posts.length) {
      list.innerHTML = '';
      stateEl.innerHTML = stateBox('Belum ada artikel', 'Tulis artikel pertama untuk microblog publik.',
        '', '<button type="button" class="btn btn-primary btn-sm" id="empty-add-post">+ Tulis Artikel</button>');
      $('#empty-add-post').addEventListener('click', function () { openPostModal(null); });
      return;
    }

    stateEl.innerHTML = '';
    list.innerHTML = state.posts.map(function (post) {
      var tags = (post.tags || []).map(function (t) { return '<span class="chip">' + esc(t) + '</span>'; }).join(' ');
      return (
        '<div class="post-row" data-id="' + esc(post.id) + '">' +
        '  <img src="' + esc(post.image || 'assets/img/bun.svg') + '" alt="Ilustrasi ' + esc(post.title) + '" width="74" height="58">' +
        '  <div class="post-info">' +
        '    <h3>' + esc(post.title) + '</h3>' +
        '    <div class="meta"><span>' + esc(window.MB.formatDate(post.date)) + '</span>' + tags + '</div>' +
        '  </div>' +
        '  <div class="row-actions">' +
        '    <button type="button" class="btn btn-ghost btn-sm" data-edit-post="' + esc(post.id) + '">Edit</button>' +
        '    <button type="button" class="btn btn-danger btn-sm" data-del-post="' + esc(post.id) + '">Hapus</button>' +
        '  </div>' +
        '</div>'
      );
    }).join('');
  }

  function initPostsCRUD() {
    $('#add-post-btn').addEventListener('click', function () { openPostModal(null); });

    $('#posts-list').addEventListener('click', function (e) {
      var edit = e.target.closest('[data-edit-post]');
      var del = e.target.closest('[data-del-post]');
      if (edit) {
        var p = state.posts.filter(function (x) { return x.id === edit.dataset.editPost; })[0];
        if (p) openPostModal(p);
      } else if (del) {
        deletePost(del.dataset.delPost);
      }
    });
  }

  function postFormHTML(post) {
    var today = new Date().toISOString().slice(0, 10);
    return (
      '<form id="post-form" novalidate>' +
      '  <div class="field"><label for="po-title">Judul <span class="req">*</span></label>' +
      '    <input id="po-title" type="text" maxlength="120" value="' + esc(post ? post.title : '') + '">' +
      '    <p class="field-error" id="po-title-err">Judul minimal 5 karakter.</p></div>' +
      '  <div class="field-row">' +
      '    <div class="field"><label for="po-date">Tanggal</label>' +
      '      <input id="po-date" type="date" value="' + esc(post ? String(post.date).slice(0, 10) : today) + '"></div>' +
      '    <div class="field"><label for="po-tags">Tag (pisahkan dengan koma)</label>' +
      '      <input id="po-tags" type="text" placeholder="cerita, harga" value="' + esc(post ? (post.tags || []).join(', ') : '') + '"></div>' +
      '  </div>' +
      '  <div class="field"><label for="po-excerpt">Ringkasan (tampil di kartu)</label>' +
      '    <textarea id="po-excerpt" maxlength="240" style="min-height:70px">' + esc(post ? post.excerpt : '') + '</textarea></div>' +
      '  <div class="field"><label for="po-body">Isi artikel <span class="req">*</span> <span style="font-weight:400;color:var(--muted)">(pisahkan paragraf dengan baris kosong)</span></label>' +
      '    <textarea id="po-body" style="min-height:160px">' + esc(post ? post.body : '') + '</textarea>' +
      '    <p class="field-error" id="po-body-err">Isi artikel minimal 20 karakter.</p></div>' +
      '</form>'
    );
  }

  function openPostModal(post) {
    var isNew = !post;
    var overlay = window.MBUI.openModal({
      title: isNew ? 'Tulis Artikel' : 'Edit Artikel',
      body: postFormHTML(post),
      footer:
        '<button type="button" class="btn btn-ghost" data-cancel>Batal</button>' +
        '<button type="button" class="btn btn-primary" data-save>' + (isNew ? 'Terbitkan' : 'Simpan') + '</button>'
    });

    overlay.querySelector('[data-cancel]').addEventListener('click', window.MBUI.closeModal);
    overlay.querySelector('[data-save]').addEventListener('click', function () {
      var title = overlay.querySelector('#po-title').value.trim();
      var date = overlay.querySelector('#po-date').value || new Date().toISOString().slice(0, 10);
      var tags = overlay.querySelector('#po-tags').value
        .split(',').map(function (t) { return t.trim(); }).filter(Boolean).slice(0, 4);
      var excerpt = overlay.querySelector('#po-excerpt').value.trim();
      var body = overlay.querySelector('#po-body').value.trim();

      var valid = true;
      function mark(id, ok) {
        var input = overlay.querySelector(id);
        input.setAttribute('aria-invalid', ok ? 'false' : 'true');
        overlay.querySelector(id + '-err').classList.toggle('show', !ok);
        if (!ok) valid = false;
      }
      mark('#po-title', title.length >= 5);
      mark('#po-body', body.length >= 20);
      if (!valid) { toast('Periksa kembali form — ada isian yang belum benar.', 'error'); return; }

      var list = state.posts.slice();
      if (isNew) {
        list.push({ id: window.MB.uid('post'), title: title, date: date, tags: tags, excerpt: excerpt, body: body, image: 'assets/img/toast.svg' });
      } else {
        list = list.map(function (x) {
          return x.id === post.id
            ? { id: x.id, title: title, date: date, tags: tags, excerpt: excerpt, body: body, image: x.image }
            : x;
        });
      }

      if (window.MB.savePosts(list)) {
        state.posts = list;
        log(isNew ? 'Menerbitkan artikel' : 'Mengubah artikel', title);
        window.MBUI.closeModal();
        refreshAll();
        toast(isNew ? 'Artikel “' + title + '” terbit.' : 'Perubahan artikel disimpan.');
      } else {
        toast('Gagal menyimpan — localStorage tidak tersedia atau penuh.', 'error');
      }
    });

    overlay.querySelector('#po-title').focus();
  }

  function deletePost(id) {
    var post = state.posts.filter(function (x) { return x.id === id; })[0];
    if (!post) return;
    window.MBUI.confirmDialog({
      title: 'Hapus artikel?',
      message: '“' + post.title + '” akan dihapus dari microblog publik.',
      confirmLabel: 'Hapus Artikel'
    }).then(function (ok) {
      if (!ok) return;
      var list = state.posts.filter(function (x) { return x.id !== id; });
      if (window.MB.savePosts(list)) {
        state.posts = list;
        log('Menghapus artikel', post.title);
        refreshAll();
        toast('Artikel “' + post.title + '” dihapus.', 'info');
      } else {
        toast('Gagal menghapus — penyimpanan tidak tersedia.', 'error');
      }
    });
  }

  /* ---------- Data view ---------- */

  function initDataView() {
    $('#export-btn').addEventListener('click', function () {
      var payload = { exportedAt: new Date().toISOString(), products: state.products, posts: state.posts };
      try {
        var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'makassar-bakery-data.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
        toast('Data diekspor sebagai makassar-bakery-data.json');
      } catch (e) {
        toast('Ekspor gagal: ' + (e && e.message), 'error');
      }
    });

    $('#import-file').addEventListener('change', function () {
      var file = this.files && this.files[0];
      this.value = '';
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var data = JSON.parse(String(reader.result));
          if (!data || !Array.isArray(data.products) || !Array.isArray(data.posts)) {
            throw new Error('Struktur berkas tidak dikenali');
          }
          window.MBUI.confirmDialog({
            title: 'Impor data?',
            message: 'Impor akan MENGGANTI seluruh produk dan artikel saat ini (' + data.products.length + ' produk, ' + data.posts.length + ' artikel).',
            confirmLabel: 'Impor'
          }).then(function (ok) {
            if (!ok) return;
            var okP = window.MB.saveProducts(data.products);
            var okQ = window.MB.savePosts(data.posts);
            if (okP && okQ) {
              log('Impor data', file.name);
              refreshAll();
              toast('Impor berhasil — ' + data.products.length + ' produk, ' + data.posts.length + ' artikel.');
            } else {
              toast('Impor gagal — penyimpanan tidak tersedia.', 'error');
            }
          });
        } catch (e) {
          toast('Berkas tidak valid: ' + (e && e.message), 'error');
        }
      };
      reader.onerror = function () { toast('Gagal membaca berkas.', 'error'); };
      reader.readAsText(file);
    });

    $('#reset-btn').addEventListener('click', function () {
      window.MBUI.confirmDialog({
        title: 'Reset data demo?',
        message: 'Seluruh produk dan artikel akan dikembalikan ke data contoh awal.',
        confirmLabel: 'Reset'
      }).then(function (ok) {
        if (!ok) return;
        if (window.MB.resetAll()) {
          refreshAll();
          toast('Data demo dikembalikan ke awal.', 'info');
        } else {
          toast('Reset gagal — penyimpanan tidak tersedia.', 'error');
        }
      });
    });
  }

  function renderStorageInfo() {
    var info = $('#storage-info');
    if (!info) return;
    var bytes = 0;
    try {
      Object.keys(window.localStorage).forEach(function (k) {
        if (k.indexOf('mb_') === 0) bytes += (window.localStorage.getItem(k) || '').length;
      });
    } catch (e) { /* ignore */ }
    var keys = [
      ['Produk (mb_products_v1)', state.products.length + ' item'],
      ['Artikel (mb_posts_v1)', state.posts.length + ' item'],
      ['Metadata (mb_meta_v1)', (window.MB.getMeta().changes || []).length + ' aktivitas terakhir'],
      ['Perkiraan ukuran data', (bytes / 1024).toFixed(1) + ' KB']
    ];
    info.innerHTML = keys.map(function (row) {
      return '<li><span>' + esc(row[0]) + '</span><span class="t">' + esc(row[1]) + '</span></li>';
    }).join('');
  }

  /* ---------- Boot ---------- */

  function refreshAll() {
    state.products = window.MB.getProducts();
    state.posts = window.MB.getPosts();
    renderDashboard();
    renderProducts();
    renderPosts();
    renderStorageInfo();
  }

  function init() {
    if (!window.MB.storageAvailable()) {
      $('#storage-error').hidden = false;
    }
    initLogin();
    initRouter();
    initProductsCRUD();
    initPostsCRUD();
    initDataView();

    if (isAuthed()) showAdmin();
    else showLogin();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
