/* =========================================================
   Julio Silveira — Portfólio
   JavaScript puro, sem dependências
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignorado */ } },
  };

  /* ---------- Tema claro / escuro ---------- */
  const themeBtn = $("#themeToggle");
  const themeMeta = $('meta[name="theme-color"]');
  const applyTheme = (t) => {
    root.setAttribute("data-theme", t);
    themeMeta.setAttribute("content", t === "light" ? "#f4f6fb" : "#060c1a");
    themeBtn.setAttribute("aria-label", t === "light" ? "Ativar tema escuro" : "Ativar tema claro");
    themeBtn.setAttribute("aria-pressed", String(t === "light"));
  };
  applyTheme(root.getAttribute("data-theme") || "dark");
  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    store.set("theme", next);
  });
  // acompanha o sistema enquanto o usuário não escolher manualmente
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  const onSystem = (e) => { if (!store.get("theme")) applyTheme(e.matches ? "light" : "dark"); };
  if (mq.addEventListener) mq.addEventListener("change", onSystem);

  /* ---------- Divide texto em letras ---------- */
  $$("[data-split]").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "char";
      span.textContent = ch === " " ? " " : ch;
      span.style.transitionDelay = `${0.35 + i * 0.04}s`;
      el.appendChild(span);
    });
  });

  /* ---------- Divide parágrafos em palavras ---------- */
  $$("[data-words]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="word">${w}</span>`).join(" ");
  });

  /* ---------- Luz do hero segue o ponteiro ---------- */
  const hero = $("#hero");
  const spot = $("#heroSpot");
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
    spot.style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  /* ---------- Brilho dos cards de experiência ---------- */
  $$(".card-xp").forEach((f) => {
    f.addEventListener("pointermove", (e) => {
      const r = f.getBoundingClientRect();
      f.style.setProperty("--fx", `${e.clientX - r.left}px`);
      f.style.setProperty("--fy", `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Menu mobile ---------- */
  const menuBtn = $("#menuBtn");
  const nav = $("#nav");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    body.style.overflow = open ? "hidden" : "";
  };
  menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  $$("a", nav).forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

  /* ---------- Revelação ao entrar na tela ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.classList.add("is-in");
      if (en.target.dataset.count) countUp(en.target);
      io.unobserve(en.target);
    });
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });

  $$(".fade-up").forEach((el, i) => {
    el.style.transitionDelay = `${(i % 4) * 0.08}s`;
    io.observe(el);
  });
  $$("[data-count]").forEach((el) => io.observe(el));
  $$(".card-xp").forEach((el) => io.observe(el));
  $$(".contact__title").forEach((el) => {
    $$(".char", el).forEach((c, i) => (c.style.transitionDelay = `${i * 0.025}s`));
    io.observe(el);
  });

  function countUp(el) {
    const target = +el.dataset.count;
    const pre = el.dataset.prefix || "";
    const suf = el.dataset.suffix || "";
    if (reduceMotion) { el.textContent = pre + target + suf; return; }
    const dur = 1600;
    const t = performance.now();
    const step = (now) => {
      const p = clamp((now - t) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + Math.round(target * eased) + suf;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Link ativo no menu ---------- */
  const navLinks = $$(".header__nav a");
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${en.target.id}`));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => navIO.observe(s));

  /* ---------- Efeitos de rolagem ---------- */
  const header = $("#header");
  const journey = $("#experiencia");
  const track = $("#journeyTrack");
  const bar = $("#journeyBar");
  const wordBlocks = $$("[data-words]");
  const heroTitle = $(".hero__title");
  const isDesktop = () => window.innerWidth > 860;

  function sizeJourney() {
    if (!isDesktop()) { journey.style.height = ""; track.style.transform = ""; return; }
    const dist = track.scrollWidth - window.innerWidth;
    journey.style.height = `${window.innerHeight + Math.max(dist, 0)}px`;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;
      const y = window.scrollY;

      header.classList.toggle("is-scrolled", y > 40);

      if (!reduceMotion && y < vh * 1.2) {
        heroTitle.style.transform = `translate3d(0, ${y * 0.25}px, 0)`;
        heroTitle.style.opacity = String(clamp(1 - y / (vh * 0.9), 0, 1));
      }

      if (isDesktop()) {
        const r = journey.getBoundingClientRect();
        const dist = track.scrollWidth - window.innerWidth;
        const p = clamp(-r.top / (r.height - vh || 1), 0, 1);
        track.style.transform = `translate3d(${-dist * p}px, 0, 0)`;
        bar.style.transform = `scaleX(${p})`;
      }

      wordBlocks.forEach((block) => {
        const r = block.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const words = block.children;
        const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
        const lit = Math.round(p * words.length);
        for (let i = 0; i < words.length; i++) words[i].classList.toggle("is-lit", i < lit || reduceMotion);
      });
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { sizeJourney(); onScroll(); });
  window.addEventListener("load", () => { sizeJourney(); onScroll(); });
  sizeJourney();

  /* ---------- Prévia flutuante dos projetos ---------- */
  const preview = $("#workPreview");
  const pTag = $("#workPreviewTag");
  const pTitle = $("#workPreviewTitle");
  const pLogo = $("#workPreviewLogo");
  const list = $("#workList");
  if (finePointer && preview) {
    let px = 0, py = 0, tx = 0, ty = 0, active = false;
    list.addEventListener("pointermove", (e) => { tx = e.clientX; ty = e.clientY; });
    // pré-carrega as capturas para a prévia não aparecer vazia
    $$(".work__item[data-image]", list).forEach((item) => { const i = new Image(); i.src = item.dataset.image; });
    $$(".work__item", list).forEach((item) => {
      item.addEventListener("pointerenter", () => {
        preview.style.setProperty("--h", item.dataset.hue);
        pTag.textContent = item.dataset.tag;
        pTitle.textContent = $(".work__name", item).textContent;
        const logo = item.dataset.logo;
        pLogo.hidden = !logo;
        if (logo) { const img = $("img", pLogo); img.src = logo; img.alt = item.dataset.logoAlt || ""; }
        const image = item.dataset.image;
        preview.classList.toggle("has-image", !!image);
        // URL absoluta: evita diferenças entre navegadores ao resolver url() dentro de variável CSS
        if (image) preview.style.setProperty("--img", `url("${new URL(image, document.baseURI).href}")`);
        else preview.style.removeProperty("--img");
        preview.classList.add("is-visible");
        active = true;
      });
    });
    list.addEventListener("pointerleave", () => { preview.classList.remove("is-visible"); active = false; });
    const loop = () => {
      px += (tx - px) * 0.12;
      py += (ty - py) * 0.12;
      const rot = clamp((tx - px) * 0.05, -8, 8);
      preview.style.transform = `translate3d(${px + 40}px, ${py}px, 0) translateY(-50%) rotate(${rot}deg) scale(${active ? 1 : 0.6})`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- Tradução dos depoimentos ---------- */
  $$("[data-translate]").forEach((btn) => {
    const quote = document.getElementById(btn.dataset.translate);
    const label = $(".testimonial__translate-label", btn);
    btn.addEventListener("click", () => {
      const toPt = btn.getAttribute("aria-pressed") !== "true";
      $$(".testimonial__text", quote).forEach((t) => { t.hidden = (t.dataset.lang === "pt") !== toPt; });
      btn.setAttribute("aria-pressed", String(toPt));
      label.textContent = toPt ? "Ver original em inglês" : "Traduzir para português";
    });
  });

  /* ---------- Filtro + paginação de certificados ---------- */
  const certChips = $$(".certs__chip");
  const certCards = $$("#certsGrid .cert");
  const certPager = $("#certsPager");
  const CERTS_PER_PAGE = 6;
  let certFilter = "rel";
  let certPage = 1;
  const renderCerts = (scroll) => {
    const list = certCards.filter((c) => certFilter === "all" || c.dataset.tags.split(" ").includes(certFilter));
    const pages = Math.max(1, Math.ceil(list.length / CERTS_PER_PAGE));
    certPage = Math.min(Math.max(1, certPage), pages);
    const from = (certPage - 1) * CERTS_PER_PAGE;
    const visible = new Set(list.slice(from, from + CERTS_PER_PAGE));
    let i = 0;
    certCards.forEach((card) => {
      const show = visible.has(card);
      card.hidden = !show;
      card.classList.toggle("is-shown", false);
      if (show) {
        void card.offsetWidth;
        card.style.animationDelay = `${i++ * 0.05}s`;
        card.classList.toggle("is-shown", true);
      }
    });
    certChips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.filter === certFilter)));
    if (certPager) {
      let html = "";
      if (pages > 1) {
        html += `<button type="button" class="certs__page certs__page--nav" data-page="${certPage - 1}" aria-label="Página anterior"${certPage === 1 ? " disabled" : ""}>←</button>`;
        for (let n = 1; n <= pages; n++) {
          html += `<button type="button" class="certs__page" data-page="${n}" aria-label="Página ${n}"${n === certPage ? ' aria-current="page"' : ""}>${n}</button>`;
        }
        html += `<button type="button" class="certs__page certs__page--nav" data-page="${certPage + 1}" aria-label="Próxima página"${certPage === pages ? " disabled" : ""}>→</button>`;
        html += `<span class="certs__count">${from + 1}–${from + visible.size} de ${list.length}</span>`;
      }
      certPager.innerHTML = html;
      certPager.hidden = pages <= 1;
    }
    if (scroll) {
      const bar = $(".certs__filter");
      const top = bar.getBoundingClientRect().top;
      if (top < 0 || top > window.innerHeight * 0.6) bar.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  };
  certChips.forEach((c) => c.addEventListener("click", () => { certFilter = c.dataset.filter; certPage = 1; renderCerts(false); }));
  if (certPager) certPager.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-page]");
    if (!btn || btn.disabled) return;
    certPage = Number(btn.dataset.page);
    renderCerts(true);
  });
  if (certChips.length) renderCerts(false);

  /* ---------- Intro (no fim: depende de tudo acima já inicializado) ---------- */
  const start = () => {
    body.classList.remove("is-loading");
    body.classList.add("is-ready");
    onScroll();
  };
  let introSeen = false;
  try { introSeen = sessionStorage.getItem("introSeen") === "1"; sessionStorage.setItem("introSeen", "1"); } catch (e) { /* ignorado */ }
  if (reduceMotion || introSeen) {
    start();
  } else {
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.all([fonts, new Promise((r) => setTimeout(r, 1250))]).then(start);
  }

  /* ---------- Artigos do Medium ----------
     Junta o feed ao vivo (RSS do Medium convertido em JSON pelo rss2json, pois o Medium não libera CORS)
     com data/medium-posts.json (gerado pela GitHub Action, guarda também os posts antigos que saem do feed).
     Se um falhar, usa o outro. O mais recente vira destaque; o resto entra na grade, com "Ver mais". */
  const postsSection = $("#artigos");
  if (postsSection && window.fetch) {
    const POSTS_FIRST = 7; // destaque + 2 linhas de 3
    const POSTS_STEP = 6;
    const SUMMARY_LEN = 220;
    const mediumUser = postsSection.dataset.mediumUser;
    const el = (tag, cls, text) => {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    };
    const fmtDate = (iso) => {
      const d = new Date(iso);
      if (isNaN(d)) return "";
      return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replace(/\./g, "");
    };
    const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : null);
    const isPixel = (u) => /\/_\/stat\?|stat\?event=/.test(u || "");
    const summarize = (text) => {
      if (text.length <= SUMMARY_LEN) return text;
      const cut = text.slice(0, SUMMARY_LEN);
      const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
      if (end > 120) return cut.slice(0, end + 1);
      return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:—-]+$/, "") + "…";
    };
    const fetchJson = (url, ms) => {
      const ctrl = window.AbortController ? new AbortController() : null;
      const timer = ctrl && setTimeout(() => ctrl.abort(), ms);
      return fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: "no-cache" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
        .finally(() => timer && clearTimeout(timer));
    };

    // Converte a resposta do rss2json no mesmo formato do JSON da Action.
    const fromLive = (data) => {
      if (!data || data.status !== "ok" || !Array.isArray(data.items)) throw new Error("feed inválido");
      const posts = data.items.map((it) => {
        const doc = new DOMParser().parseFromString(it.content || it.description || "", "text/html");
        const firstImg = [...doc.querySelectorAll("img")].map((i) => i.getAttribute("src")).find((s) => s && !isPixel(s));
        doc.querySelectorAll("figure, h1, h2, h3, h4, pre, blockquote, img").forEach((n) => n.remove());
        const text = (doc.body.textContent || "").replace(/\s+/g, " ").trim();
        const thumb = isPixel(it.thumbnail) ? null : it.thumbnail;
        return {
          title: it.title,
          link: (it.link || "").split("?")[0],
          date: it.pubDate ? it.pubDate.replace(" ", "T") + "Z" : null,
          summary: summarize(text),
          image: thumb || firstImg || null,
          readingMinutes: Math.max(1, Math.round(text.split(" ").length / 220)),
          tags: (it.categories || []).slice(0, 4),
        };
      });
      return { profile: `https://medium.com/@${mediumUser}`, posts };
    };

    const render = (data) => {
      const posts = data && Array.isArray(data.posts) ? data.posts.filter((p) => p.title && safeUrl(p.link)) : [];
      if (!posts.length) throw new Error("sem posts");
      const grid = $("#postsGrid");
      const moreBtn = $("#postsMore");
      grid.textContent = "";
      grid.dataset.total = String(posts.length);
      const addCard = (p, i) => {
        const card = el("a", `cert post fade-up${i === 0 ? " post--featured" : ""}`);
        card.href = p.link; card.target = "_blank"; card.rel = "noopener";
        card.setAttribute("aria-label", `${p.title} (abre no Medium)`);
        const media = el("div", "post__media");
        if (safeUrl(p.image)) {
          const img = el("img");
          img.src = p.image; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
          img.width = 640; img.height = 360;
          media.append(img);
        } else {
          media.classList.add("post__media--empty");
          media.textContent = "M";
          media.setAttribute("aria-hidden", "true");
        }
        const body = el("div", "post__body");
        const top = el("div", "cert__top");
        top.append(
          el("span", "cert__issuer", `Medium${p.readingMinutes ? ` · ${p.readingMinutes} min` : ""}`),
          el("span", "cert__date", fmtDate(p.date))
        );
        body.append(top, el("h3", "cert__title", p.title));
        if (p.summary) body.append(el("p", "post__summary", p.summary));
        if (Array.isArray(p.tags) && p.tags.length) {
          const ul = el("ul", "cert__tags");
          p.tags.slice(0, 3).forEach((t) => ul.append(el("li", null, t)));
          body.append(ul);
        }
        body.append(el("span", "cert__link", "Ler no Medium ↗"));
        card.append(media, body);
        grid.append(card);
        io.observe(card);
        return card;
      };
      let shown = 0;
      const showMore = (n) => {
        const batch = posts.slice(shown, shown + n);
        const cards = batch.map((p, k) => addCard(p, shown + k));
        shown += batch.length;
        const rest = posts.length - shown;
        if (moreBtn) {
          moreBtn.hidden = rest <= 0;
          moreBtn.textContent = `Ver mais artigos (${rest})`;
        }
        return cards;
      };
      showMore(POSTS_FIRST);
      if (moreBtn) {
        moreBtn.onclick = () => {
          const cards = showMore(POSTS_STEP);
          if (cards[0]) cards[0].focus({ preventScroll: true });
        };
      }
      const profile = $("#postsProfile");
      if (profile && safeUrl(data.profile)) profile.href = data.profile;
      postsSection.hidden = false;
      $$("[data-nav-posts]").forEach((a) => (a.hidden = false));
    };

    const feed = `https://medium.com/feed/@${encodeURIComponent(mediumUser || "")}`;
    const live = mediumUser
      ? fetchJson(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`, 5000).then(fromLive)
      : Promise.reject(new Error("sem usuário"));
    const backup = fetchJson("data/medium-posts.json", 5000);
    Promise.allSettled([live, backup]).then(([a, b]) => {
      const liveData = a.status === "fulfilled" ? a.value : null;
      const backupData = b.status === "fulfilled" ? b.value : null;
      const seen = new Set();
      const posts = [...((liveData && liveData.posts) || []), ...((backupData && backupData.posts) || [])]
        .filter((p) => p && p.link && !seen.has(p.link.split("?")[0]) && seen.add(p.link.split("?")[0]))
        .sort((x, y) => (new Date(y.date) || 0) - (new Date(x.date) || 0));
      try {
        render({ profile: (liveData || backupData || {}).profile, posts });
      } catch (e) { /* sem posts: a seção continua oculta */ }
    });
  }

  /* ---------- Ano ---------- */
  $("#year").textContent = new Date().getFullYear();
})();
