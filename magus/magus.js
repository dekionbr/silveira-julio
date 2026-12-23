/* Comparação antes e depois. O resto da página usa /loci/loci.js. */
(() => {
  "use strict";
  const box = document.getElementById("compare");
  const range = box.querySelector("input");
  const update = () => {
    box.style.setProperty("--x", `${range.value}%`);
    range.setAttribute("aria-valuetext", `${range.value}% do site de 2013`);
  };
  range.addEventListener("input", update);
  update();
})();
