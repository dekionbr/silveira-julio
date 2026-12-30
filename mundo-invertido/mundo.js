/* O quadro do jogo acompanha a altura do conteúdo. O resto da página usa /loci/loci.js. */
(() => {
  "use strict";
  const frame = document.getElementById("jogo");
  const observar = () => {
    const doc = frame.contentDocument;
    const jogo = doc && doc.querySelector(".jogo");
    if (!jogo) return;
    new ResizeObserver(() => { frame.style.height = `${Math.ceil(jogo.getBoundingClientRect().height)}px`; }).observe(jogo);
  };
  frame.addEventListener("load", observar);
  observar();
})();
