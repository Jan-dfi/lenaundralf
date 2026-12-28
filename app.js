/* =========================================================
   LENA & JAN BÜCHER – ATELIER V2 INTERACTIONS
   ========================================================= */
(function () {
  const BOOKS = window.BOOKS || [];
  const PUBLISHED = BOOKS.filter(b => !!b.link);
  const SOON = BOOKS.filter(b => !b.link);

  const $ = id => document.getElementById(id);
  function zaehle(path, title) {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title, event: true }); } catch (e) {}
  }

  const esc = s => String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');

  // Nur bekannte Quellen übernehmen. Keine Cookies oder Nutzerkennungen.
  const kanal = (() => {
    const q = new URLSearchParams(location.search);
    const aliases = {ig:'instagram', instagram:'instagram', tt:'tiktok', tiktok:'tiktok',
                     pin:'pinterest', pinterest:'pinterest', homepage:'homepage'};
    const source = (q.get('utm_source') || q.get('quelle') || '').toLowerCase();
    if (Object.prototype.hasOwnProperty.call(aliases, source)) return aliases[source];
    let host = '';
    try { host = new URL(document.referrer).hostname; } catch (_) {}
    if (/(^|\.)instagram\.com$/.test(host) || /Instagram/i.test(navigator.userAgent)) return 'instagram';
    if (/(^|\.)tiktok\.com$/.test(host) || /musical_ly|BytedanceWebview|TikTok|trill_/i.test(navigator.userAgent)) return 'tiktok';
    if (/(^|\.)pinterest\.(de|com)$/.test(host) || host === 'pin.it') return 'pinterest';
    return 'homepage';
  })();

  function kauflink(raw) {
    const url = new URL(raw);
    const id = url.pathname.match(/^\/dp\/([A-Z0-9]{10})\/?$/);
    if (!id || !['amazon.de','www.amazon.de'].includes(url.hostname) || url.protocol !== 'https:') return '';
    const tag = window.KANAL_TAGS?.[kanal]?.[id[1]];
    if (kanal !== 'homepage' || tag) {
      ['maas','ref_','tag'].forEach(k => url.searchParams.delete(k));
      if (/^maas_adg_[a-zA-Z0-9_]+$/.test(tag || '')) {
        url.searchParams.set('maas',tag);
        url.searchParams.set('ref_','aa_maas');
        url.searchParams.set('tag','maas');
      }
    }
    return esc(url.href);
  }

  // ---------- 1. NAV SCROLL + 6-SCENE LAZY CROSSFADE CINEMAGRAPH HERO ----------
  const nav = $('nav');
  const vidA = $('heroVidA');
  const vidB = $('heroVidB');
  const dotsWrap = $('sceneDots');
  const videoToggle = $('videoToggle');

  const HERO_SCENES = [
    { label: 'Balkon', mp4: 'hero/hero-3a-balkon.mp4', poster: 'hero/hero-3a-balkon.jpg' },
    { label: 'Lesehöhle', mp4: 'hero/hero-4a-tipi.mp4', poster: 'hero/hero-4a-tipi.jpg' },
    { label: 'Im Zug', mp4: 'hero/hero-1-zug.mp4', poster: 'hero/hero-1-zug.jpg' },
    { label: 'Flussufer', mp4: 'hero/hero-2-fluss.mp4', poster: 'hero/hero-2-fluss.jpg' },
    { label: 'Buchhandlung', mp4: 'hero/hero-5-buchhandlung.mp4', poster: 'hero/hero-5-buchhandlung.jpg' },
    { label: 'Atelier', mp4: 'hero/hero-0-kaffee.mp4', poster: 'hero/hero-0-kaffee.jpg' }
  ];

  let activeScene = 0;
  let activeSlot = 0; // 0 = vidA, 1 = vidB
  let paused = false;
  let sceneTimer = null;

  function onScroll() {
    const y = window.scrollY || 0;
    nav.classList.toggle('scrolled', y > 36);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function renderSceneDots() {
    if (!dotsWrap) return;
    dotsWrap.innerHTML =
      `<span class="scene-label" id="sceneLabel">${esc(HERO_SCENES[activeScene].label)}</span>` +
      HERO_SCENES.map((s, i) =>
        `<button class="scene-dot ${i === activeScene ? 'active' : ''}" data-scene="${i}" type="button" title="${esc(s.label)}" aria-label="Szene: ${esc(s.label)}"></button>`
      ).join('');
    dotsWrap.querySelectorAll('.scene-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        switchHeroScene(+dot.dataset.scene);
        startSceneTimer();
      });
    });
  }

  function updateDotsUI() {
    const lbl = $('sceneLabel');
    if (lbl) lbl.textContent = HERO_SCENES[activeScene].label;
    dotsWrap.querySelectorAll('.scene-dot').forEach((d, i) =>
      d.classList.toggle('active', i === activeScene)
    );
  }

  function switchHeroScene(nextIdx) {
    const target = ((nextIdx % HERO_SCENES.length) + HERO_SCENES.length) % HERO_SCENES.length;
    if (target === activeScene) return;
    activeScene = target;
    updateDotsUI();

    const curVid = activeSlot === 0 ? vidA : vidB;
    const nxtVid = activeSlot === 0 ? vidB : vidA;
    const sc = HERO_SCENES[target];

    nxtVid.poster = sc.poster;
    nxtVid.src = sc.mp4;
    nxtVid.load();

    const doSwap = () => {
      if (!paused) nxtVid.play().catch(() => {});
      nxtVid.classList.add('active');
      curVid.classList.remove('active');
      activeSlot = activeSlot === 0 ? 1 : 0;
      setTimeout(() => {
        if (!curVid.classList.contains('active')) curVid.pause();
      }, 2500);
    };

    if (nxtVid.readyState >= 2) doSwap();
    else nxtVid.addEventListener('canplay', doSwap, { once: true });
  }

  function startSceneTimer() {
    clearInterval(sceneTimer);
    sceneTimer = setInterval(() => {
      if (!paused) switchHeroScene(activeScene + 1);
    }, 45000);
  }

  if (videoToggle) {
    videoToggle.addEventListener('click', () => {
      paused = !paused;
      const curVid = activeSlot === 0 ? vidA : vidB;
      if (paused) curVid.pause();
      else curVid.play().catch(() => {});
      videoToggle.textContent = paused ? '▶ Play' : '❚❚ Pause';
    });
  }

  renderSceneDots();
  startSceneTimer();

  // ---------- 2. INTERAKTIVE REITER-BIBLIOTHEK ----------
  function bookGroup(b) {
    if (b.cat === 'Ratgeber') return 'ratgeber';
    if (b.cat === 'Ausmalen') return 'ausmalen';
    if (b.cat === 'Humor') return 'humor';
    return 'kinder';
  }

  const TABS = [
    { key: 'alle', label: 'Alle Bücher' },
    { key: 'ratgeber', label: 'Praxis-Ratgeber' },
    { key: 'kinder', label: 'Kinder & Familie' },
    { key: 'ausmalen', label: 'Ausmalen & Kreativ' },
    { key: 'humor', label: 'Humor & Geschenk' },
    { key: 'ebook', label: 'Kindle E-Books' }
  ];

  let activeTab = 'alle';
  let activeAuthor = 'alle';
  let searchQuery = '';

  function filterList(tabKey = activeTab, author = activeAuthor, query = searchQuery) {
    const q = query.trim().toLowerCase();
    return PUBLISHED.filter(b => {
      if (tabKey === 'ebook' && !b.ebook) return false;
      if (['ratgeber', 'kinder', 'ausmalen', 'humor'].includes(tabKey) && bookGroup(b) !== tabKey) return false;
      if (author !== 'alle' && b.by !== author) return false;
      if (q && !(b.title + ' ' + b.by + ' ' + b.cat + ' ' + b.meta + ' ' + b.text).toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderSidebarTabs() {
    $('catTabs').innerHTML = TABS.map(t => {
      const cnt = filterList(t.key, 'alle', '').length;
      return `
        <button class="cat-row ${t.key === activeTab ? 'active' : ''}" data-tab="${t.key}" type="button">
          <span class="cat-name">${esc(t.label)} <span class="cat-arrow" aria-hidden="true">→</span></span>
          <span class="cat-count">${cnt}</span>
        </button>
      `;
    }).join('');

    $('catTabs').querySelectorAll('.cat-row').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        activeAuthor = 'alle';
        syncAuthorPills();
        zaehle('filter/' + activeTab, 'Filter: ' + activeTab);
        renderLibrary();
      });
    });
  }

  function syncAuthorPills() {
    document.querySelectorAll('.author-pill').forEach(p =>
      p.classList.toggle('active', p.dataset.author === activeAuthor)
    );
  }

  function renderLibrary() {
    $('catTabs').querySelectorAll('.cat-row').forEach(r =>
      r.classList.toggle('active', r.dataset.tab === activeTab)
    );

    const list = filterList();
    const galEl = $('gallery');

    if (!list.length) {
      galEl.innerHTML = `<p style="color:var(--ink-muted);grid-column:1/-1;padding:24px 0;">Kein Buch für „${esc(searchQuery)}“ gefunden.</p>`;
      return;
    }

    const ICO_BOOK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>`;
    const ICO_KINDLE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="9" y1="18" x2="15" y2="18"/></svg>`;

    galEl.innerHTML = list.map(b => {
      const pills = [`<span class="fmt-pill tb">${ICO_BOOK}Taschenbuch</span>`];
      if (b.ebook) pills.push(`<span class="fmt-pill eb">${ICO_KINDLE}+ Kindle E-Book</span>`);
      if (b.hardcover) pills.push(`<span class="fmt-pill hc">+ Hardcover</span>`);
      return `
        <button class="g-item" data-id="${b.id}" aria-label="${esc(b.title)} öffnen">
          <div class="g-stage">
            <div class="g-cover-wrap">
              <img src="${b.img}" alt="Cover: ${esc(b.title)}" loading="lazy">
            </div>
            <span class="g-peek-pill">${b.vorschau ? `Blick ins Buch · ${b.vorschau} S.` : 'Details ansehen'}</span>
          </div>
          <div class="g-formats">${pills.join('')}</div>
          <h3 class="g-title">${esc(b.title)}</h3>
          <p class="g-meta">${esc(b.by)} · ${esc(b.meta)}</p>
        </button>
      `;
    }).join('');

    galEl.querySelectorAll('.g-item').forEach(el => {
      el.addEventListener('click', () => openModal(+el.dataset.id, -1));
    });
  }

  document.querySelectorAll('.author-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      activeAuthor = pill.dataset.author;
      if (activeAuthor !== 'alle') activeTab = 'alle';
      syncAuthorPills();
      renderLibrary();
    });
  });

  $('gallerySearch').addEventListener('input', (e) => {
    searchQuery = e.target.value;
    if (searchQuery.trim()) activeTab = 'alle';
    renderLibrary();
  });

  document.querySelectorAll('[data-jump-tab]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      activeTab = btn.dataset.jumpTab;
      activeAuthor = 'alle';
      syncAuthorPills();
      renderLibrary();
      $('bibliothek').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-jump-author]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      activeTab = 'alle';
      activeAuthor = btn.dataset.jumpAuthor;
      syncAuthorPills();
      renderLibrary();
      $('bibliothek').scrollIntoView({ behavior: 'smooth' });
    });
  });

  $('navSearchBtn').addEventListener('click', () => {
    $('bibliothek').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => $('gallerySearch').focus(), 420);
  });

  renderSidebarTabs();
  renderLibrary();

  // ---------- 3. DEMNÄCHST COVERS ----------
  $('soonCovers').innerHTML = SOON.map(b => `
    <button data-id="${b.id}" title="${esc(b.title)} (Bald erhältlich)" aria-label="${esc(b.title)}">
      <img src="${b.img}" alt="Cover: ${esc(b.title)}" loading="lazy">
    </button>
  `).join('');
  $('soonCovers').querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => openModal(+btn.dataset.id, -1));
  });

  // ---------- 4. DARK LUXURY MODAL WITH DOUBLE-PAGE SPREAD ----------
  const modal = $('readerModal');
  let curBook = null;
  let curSpread = -1;
  const isTwoUp = () => window.innerWidth >= 680;

  function openModal(id, startSpread = -1) {
    const b = BOOKS.find(x => x.id === id);
    if (!b) return;
    curBook = b;

    $('mCoverImg').src = b.img;
    $('mCoverImg').alt = 'Cover: ' + b.title;
    $('mCat').textContent = b.cat;
    $('mTitle').textContent = b.title;
    $('mBy').textContent = 'von ' + b.by;
    $('mMeta').textContent = b.meta;
    $('mTxt').textContent = b.text;
    $('mFacts').innerHTML = b.facts
      .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
      .join('');

    const btns = [];
    if (b.link) btns.push(`<a class="btn-gold" href="${kauflink(b.link)}" target="_blank" rel="noopener">Taschenbuch bei Amazon →</a>`);
    else btns.push(`<span class="btn-ghost" style="opacity:.75;cursor:default;">Bald erhältlich</span>`);
    if (b.ebook) btns.push(`<a class="btn-ghost" href="${kauflink(b.ebook.url)}" target="_blank" rel="noopener">Kindle E-Book (${esc(b.ebook.price)}) →</a>`);
    if (b.hardcover) btns.push(`<a class="btn-ghost" href="${kauflink(b.hardcover.url)}" target="_blank" rel="noopener">Hardcover →</a>`);
    $('mAction').innerHTML = `<div class="m-actions">${btns.join('')}</div>`;

    if (startSpread >= 0 && b.vorschau > 0) showSpread(startSpread);
    else showModalCover();

    zaehle('buch/' + b.slug, 'Buch angesehen: ' + b.title);
    history.replaceState(null, '', '#' + b.slug);
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function showModalCover() {
    curSpread = -1;
    $('mCoverWrap').hidden = false;
    $('mViewerWrap').hidden = true;
    const peekBtn = $('mPeekBtn');
    if (curBook && curBook.vorschau > 0) {
      peekBtn.hidden = false;
      peekBtn.textContent = `Blick ins Buch · ${curBook.vorschau} Seiten`;
    } else {
      peekBtn.hidden = true;
    }
  }

  function totalSteps() {
    if (!curBook || !curBook.vorschau) return 0;
    return isTwoUp() ? Math.ceil(curBook.vorschau / 2) : curBook.vorschau;
  }

  function showSpread(step) {
    if (!curBook || !curBook.vorschau) return;
    const maxStep = totalSteps() - 1;
    curSpread = Math.max(0, Math.min(step, maxStep));
    $('mCoverWrap').hidden = true;
    $('mViewerWrap').hidden = false;

    const vBase = curBook.vorschauBase || `vorschau/${curBook.ordner}`;
    const spreadEl = $('spreadBook');
    if (isTwoUp()) {
      const p1 = curSpread * 2 + 1;
      const p2 = p1 + 1 <= curBook.vorschau ? p1 + 1 : null;
      spreadEl.classList.toggle('two-up', !!p2);
      spreadEl.innerHTML = p2
        ? `<img src="${vBase}/${p1}.jpg" alt="${esc(curBook.title)} – Seite ${p1}"><img src="${vBase}/${p2}.jpg" alt="${esc(curBook.title)} – Seite ${p2}">`
        : `<img src="${vBase}/${p1}.jpg" alt="${esc(curBook.title)} – Seite ${p1}">`;
      $('mPageLabel').textContent = p2 ? `Seiten ${p1}–${p2} von ${curBook.vorschau}` : `Seite ${p1} von ${curBook.vorschau}`;
    } else {
      const p1 = curSpread + 1;
      spreadEl.classList.remove('two-up');
      spreadEl.innerHTML = `<img src="${vBase}/${p1}.jpg" alt="${esc(curBook.title)} – Seite ${p1}">`;
      $('mPageLabel').textContent = `Seite ${p1} von ${curBook.vorschau}`;
    }

    const n = totalSteps();
    $('mDots').innerHTML = Array.from({ length: n }, (_, i) => `<i class="${i === curSpread ? 'on' : ''}"></i>`).join('');
    $('mPrev').disabled = curSpread <= 0;
    $('mNext').disabled = curSpread >= n - 1;
  }

  function turnSpread(delta) {
    if (!curBook || curSpread < 0) return;
    const next = curSpread + delta;
    if (next < 0 || next >= totalSteps()) return;
    const spreadEl = $('spreadBook');
    spreadEl.classList.add('turning');
    setTimeout(() => {
      showSpread(next);
      spreadEl.classList.remove('turning');
    }, 180);
  }

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    curBook = null;
    curSpread = -1;
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }

  $('mPeekBtn').addEventListener('click', () => { if (curBook) zaehle('leseprobe/' + curBook.slug, 'Leseprobe geöffnet: ' + curBook.title); showSpread(0); });
  $('mBackCover').addEventListener('click', showModalCover);
  $('mPrev').addEventListener('click', () => turnSpread(-1));
  $('mNext').addEventListener('click', () => turnSpread(1));
  $('modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  window.addEventListener('keydown', (e) => {
    if (!curBook) return;
    if (e.key === 'Escape') closeModal();
    if (curSpread >= 0 && e.key === 'ArrowRight') turnSpread(1);
    if (curSpread >= 0 && e.key === 'ArrowLeft') turnSpread(-1);
  });

  // Deep-Link /#<slug> direkt öffnen
  const hashSlug = (location.hash || '').replace(/^#/, '');
  if (hashSlug) {
    const found = BOOKS.find(b => b.slug === hashSlug);
    if (found) setTimeout(() => openModal(found.id, -1), 250);
  }

  // Amazon-Klicks zählen (GoatCounter, ohne Cookies)
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="amazon."]');
    if (!a) return;
    const asin = (a.href.match(/\/dp\/([A-Z0-9]{10})/) || [])[1] || 'sonstiger-link';
    const title = ($('mTitle') && $('mTitle').textContent.trim()) || asin;
    const tagged = new URL(a.href).searchParams.has('maas');
    zaehle('kanalklick/' + kanal + '/' + asin + '/' + (tagged ? 'tag' : 'offen'), 'Amazon · ' + kanal + ' · ' + title);
    zaehle('amazon/' + asin, 'Amazon-Klick: ' + title);
  });
})();
