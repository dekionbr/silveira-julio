/* Páginas do Loci e da Magus: as mesmas interações do portfólio (js/main.js), sem o que só existe lá. */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignorado */ } },
  };

  /* ---------- Tema: a escolha vale para o site todo ---------- */
  const themeBtn = $("#themeToggle");
  const applyTheme = (t) => {
    root.setAttribute("data-theme", t);
    $('meta[name="theme-color"]').setAttribute("content", t === "light" ? "#f4f6fb" : "#060c1a");
    themeBtn.setAttribute("aria-label", t === "light" ? "Ativar tema escuro" : "Ativar tema claro");
    themeBtn.setAttribute("aria-pressed", String(t === "light"));
  };
  applyTheme(root.getAttribute("data-theme") || "dark");
  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    store.set("theme", next);
  });
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", (e) => {
    if (!store.get("theme")) applyTheme(e.matches ? "light" : "dark");
  });

  /* ---------- Textos animados ---------- */
  $$("[data-split]").forEach((el) => {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach((ch, i) => {
      const span = document.createElement("span");
      span.className = "char";
      span.textContent = ch;
      span.style.transitionDelay = `${0.15 + i * 0.04}s`;
      el.appendChild(span);
    });
  });
  const wordBlocks = $$("[data-words]");
  wordBlocks.forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="word">${w}</span>`).join(" ");
  });

  /* ---------- Luz do hero ---------- */
  const hero = $("#hero");
  hero.addEventListener("pointermove", (e) => {
    const r = hero.getBoundingClientRect();
    $("#heroSpot").style.setProperty("--mx", `${e.clientX - r.left}px`);
    $("#heroSpot").style.setProperty("--my", `${e.clientY - r.top}px`);
  });

  /* ---------- Card que vira ---------- */
  const card = $(".flip");
  const [front, back] = $$(".flip__face");
  if (card) card.addEventListener("click", () => {
    const flipped = card.getAttribute("aria-pressed") !== "true";
    card.setAttribute("aria-pressed", String(flipped));
    front.setAttribute("aria-hidden", String(flipped));
    back.setAttribute("aria-hidden", String(!flipped));
    $("#flip-dica").textContent = flipped ? "Toque para voltar à pergunta" : "Toque para virar o card";
  });

  /* ---------- Menu no celular ---------- */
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

  /* ---------- Entrada na tela e link ativo ---------- */
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("is-in");
    io.unobserve(en.target);
  }), { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
  $$(".fade-up").forEach((el) => io.observe(el));

  const navIO = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) $$("a", nav).forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${en.target.id}`));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => navIO.observe(s));

  /* ---------- Rolagem ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const vh = window.innerHeight;
      $("#header").classList.toggle("is-scrolled", window.scrollY > 40);
      wordBlocks.forEach((block) => {
        const r = block.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const lit = Math.round(clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1) * block.children.length);
        [...block.children].forEach((w, i) => w.classList.toggle("is-lit", i < lit || reduceMotion));
      });
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);

  $("#year").textContent = new Date().getFullYear();
  requestAnimationFrame(() => { body.classList.add("is-ready"); onScroll(); });
})();
