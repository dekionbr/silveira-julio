// Vira o card do topo. Sem JavaScript, a pergunta continua visível.
(() => {
  const card = document.querySelector(".flip");
  const hint = document.getElementById("flip-dica");
  const [front, back] = card.querySelectorAll(".flip__face");
  card.addEventListener("click", () => {
    const flipped = card.getAttribute("aria-pressed") !== "true";
    card.setAttribute("aria-pressed", String(flipped));
    front.setAttribute("aria-hidden", String(flipped));
    back.setAttribute("aria-hidden", String(!flipped));
    hint.textContent = flipped ? "Toque para voltar à pergunta" : "Toque para virar o card";
  });
})();
