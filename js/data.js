/* =========================================================
   Makassar Bakery — shared demo data layer
   All data lives in browser localStorage. No backend.
   Keys are versioned; seed data is used as fallback.
   ========================================================= */
(function (window) {
  'use strict';

  var KEYS = {
    products: 'mb_products_v1',
    posts: 'mb_posts_v1',
    cart: 'mb_cart_v1',
    meta: 'mb_meta_v1'
  };

  /* ---------- Seed data (used when localStorage is empty) ---------- */

  var seedProducts = [
    {
      id: 'roti-tawar-empuk',
      name: 'Roti Tawar Empuk',
      category: 'Roti Tawar',
      price: 25000,
      badge: '',
      image: 'assets/img/loaf.svg',
      desc: 'Roti tawar lembut tanpa pengawet — pas untuk sarapan, toast, dan bekal anak sekolah.'
    },
    {
      id: 'roti-srikaya-bakar',
      name: 'Roti Srikaya Bakar',
      category: 'Roti Manis',
      price: 25000,
      badge: 'Favorit',
      image: 'assets/img/toast.svg',
      desc: 'Roti bakar dengan selai srikaya legit, perpaduan klasik kedai roti khas Makassar.'
    },
    {
      id: 'roti-cokelat-lumer',
      name: 'Roti Cokelat Lumer',
      category: 'Roti Manis',
      price: 25000,
      badge: 'Terlaris',
      image: 'assets/img/chocbun.svg',
      desc: 'Roti bulat kenyal dengan isian ganache cokelat yang lumer begitu dipanaskan sebentar.'
    },
    {
      id: 'roti-pisang-bakar',
      name: 'Roti Pisang Bakar',
      category: 'Roti Manis',
      price: 25000,
      badge: '',
      image: 'assets/img/bun.svg',
      desc: 'Roti bulat isi pisang kepok bakar, manis alami terinspirasi pisang epe Makassar.'
    },
    {
      id: 'croissant-mentega',
      name: 'Croissant Mentega',
      category: 'Pastry',
      price: 25000,
      badge: '',
      image: 'assets/img/croissant.svg',
      desc: 'Renah di luar, berlapis lembut di dalam — dibakar dengan mentega premium setiap subuh.'
    },
    {
      id: 'baguette-keju',
      name: 'Baguette Keju',
      category: 'Pastry',
      price: 25000,
      badge: '',
      image: 'assets/img/baguette.svg',
      desc: 'Baguette renyah bertabur keju cheddar, pendamping sempurna pasta dan sup keluarga.'
    },
    {
      id: 'donat-kampung-gula',
      name: 'Donat Kampung Gula',
      category: 'Kue Tradisional',
      price: 25000,
      badge: '',
      image: 'assets/img/donut.svg',
      desc: 'Donat kentang ringan bertabur gula halus, resep warung kampung yang selalu dicari pagi.'
    },
    {
      id: 'bolu-pandan-kukus',
      name: 'Bolu Pandan Kukus',
      category: 'Kue Tradisional',
      price: 25000,
      badge: 'Baru',
      image: 'assets/img/cake.svg',
      desc: 'Bolu kukus wangi pandan bertekstur spon lembut, dimasak kukus tanpa oven.'
    }
  ];

  var seedPosts = [
    {
      id: 'kenapa-rp25k',
      title: 'Kenapa Semua Roti Kami Rp 25.000?',
      date: '2026-12-05',
      tags: ['cerita', 'harga'],
      image: 'assets/img/loaf.svg',
      excerpt: 'Satu harga untuk semua varian bukan trik pemasaran. Ini cara kami menjaga transaksi tetap cepat dan harga tetap jujur.',
      body: 'Setiap pagi kami mendengar hal yang sama di depan kasir: "kalau yang ini berapa?" Pertanyaan sederhana itu kami jawab dengan kebijakan yang agak aneh di telinga sebagian orang — semua roti di Makassar Bakery dijual Rp 25.000, tidak kecuali.\n\nSatu harga membuat semua orang bisa memilih berdasarkan selera, bukan berdasarkan isi dompet. Anak sekolah di Panakkukang dan pekerja kantor di Soreang berdiri di barisan yang sama, mengambil croissant atau roti tawar dengan hitungan yang sama gampangnya.\n\nSatu harga juga memangkas waktu antre. Kasir tidak perlu memindai puluhan label, dan kami tidak perlu mencetak ulang spanduk setiap kali harga telur naik. Hemat waktu kami diarahkan ke hal yang lebih penting: kualitas adonan.\n\nApakah ini untuk selamanya? Kami jujur — selama biaya bahan masih bisa kami jaga dengan bahan lokal Sulawesi Selatan, jawabannya iya.'
    },
    {
      id: 'jadwal-bakar-segar',
      title: 'Jadwal Bakar Segar Minggu Ini',
      date: '2026-12-10',
      tags: ['info', 'jadwal'],
      image: 'assets/img/baguette.svg',
      excerpt: 'Tiga gelombang pemanggang setiap hari — 06.00, 10.00, dan 16.00 WITA. Simpan jadwalnya agar roti yang kamu dapat masih hangat.',
      body: 'Supaya yang kamu terima selalu hangat, kami memanggang dalam tiga gelombang setiap hari:\n\nGelombang 1 — pukul 06.00 WITA: roti tawar, donat kampung, dan bolu pandan. Cocok untuk sarapan sebelum berangkat kerja atau sekolah.\n\nGelombang 2 — pukul 10.00 WITA: croissant mentega dan baguette keju. Pas untuk teman kopi tengah pagi di kedai sebelah.\n\nGelombang 3 — pukul 16.00 WITA: roti bakar srikaya, roti cokelat lumer, dan roti pisang. Waktu paling ramai — datang lebih awal kalau tidak mau kehabisan.\n\nTips kecil: roti apa pun yang keluar dari oven butuh 5–7 menit untuk "beristirahat" agar teksturnya pas. Minta bantuan staf kami menyimpan satu lubuk untukmu, atau pesan lewat WhatsApp untuk diambil sore.'
    },
    {
      id: 'resep-srikaya',
      title: 'Roti Bakar Srikaya ala Kedai, 15 Menit Jadi',
      date: '2026-12-12',
      tags: ['resep', 'tips'],
      image: 'assets/img/toast.svg',
      excerpt: 'Rahasia srikaya legit ada pada santan kental, telur, dan kesabaran mengaduk pelan. Ikuti resep singkat ini di rumah.',
      body: 'Kami sering ditanya cara membuat selai srikaya yang legit seperti di roti bakar kami. Berikut versi singkatnya:\n\nBahan: 200 ml santan kental, 3 butir telur, 120 g gula pasir, 2 lembar daun pandan, 1 sdm tepung maizena larutkan sedikit air.\n\nLangkah: kocok telur bersama gula sampai pucat, tuang santan sambil diaduk pelan, lalu masak di wajan anti lengket dengan api paling kecil. Aduk terus — jangan ditinggal — selama 12–15 menit sampai mengental dan berkilau. Masukkan larutan maizena pada menit terakhir, aduk 2 menit, matikan api, dinginkan.\n\nOleskan pada roti tawar yang sudah dibakar mentega, tekan pelan agar meresap. Kalau tidak sempat bikin sendiri, selai srikaya kami tersedia setiap gelombang bakar sore — dan rotinya tentu masih Rp 25.000.'
    }
  ];

  /* ---------- Helpers ---------- */

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function read(key) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn('[MB] Gagal membaca localStorage:', e && e.message);
      return null;
    }
  }

  function write(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('[MB] Gagal menyimpan ke localStorage:', e && e.message);
      return false;
    }
  }

  /* ---------- Public API ---------- */

  function getProducts() {
    var v = read(KEYS.products);
    return Array.isArray(v) ? v : clone(seedProducts);
  }

  function getPosts() {
    var v = read(KEYS.posts);
    return Array.isArray(v) ? v : clone(seedPosts);
  }

  function getCart() {
    var v = read(KEYS.cart);
    return Array.isArray(v) ? v : [];
  }

  function saveProducts(list) {
    return write(KEYS.products, list);
  }

  function savePosts(list) {
    return write(KEYS.posts, list);
  }

  function saveCart(list) {
    return write(KEYS.cart, list);
  }

  function getMeta() {
    var v = read(KEYS.meta);
    return v && typeof v === 'object' ? v : { lastUpdated: null, changes: [] };
  }

  function logChange(action, detail) {
    var meta = getMeta();
    meta.changes = [{ action: action, detail: detail || '', t: new Date().toISOString() }]
      .concat(meta.changes || [])
      .slice(0, 12);
    meta.lastUpdated = new Date().toISOString();
    write(KEYS.meta, meta);
  }

  function resetAll() {
    var ok = true;
    [KEYS.products, KEYS.posts, KEYS.meta, KEYS.cart].forEach(function (k) {
      try { window.localStorage.removeItem(k); } catch (e) { ok = false; }
    });
    return ok;
  }

  function storageAvailable() {
    try {
      var k = '__mb_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function formatRupiah(n) {
    var v = Math.max(0, Math.round(Number(n) || 0));
    try { return 'Rp ' + v.toLocaleString('id-ID'); } catch (e) { return 'Rp ' + v; }
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return String(iso || ''); }
  }

  window.MB = {
    KEYS: KEYS,
    seedProducts: seedProducts,
    seedPosts: seedPosts,
    getProducts: getProducts,
    getPosts: getPosts,
    getCart: getCart,
    saveProducts: saveProducts,
    savePosts: savePosts,
    saveCart: saveCart,
    getMeta: getMeta,
    logChange: logChange,
    resetAll: resetAll,
    storageAvailable: storageAvailable,
    uid: uid,
    formatRupiah: formatRupiah,
    formatDate: formatDate,
    clone: clone
  };
})(window);
