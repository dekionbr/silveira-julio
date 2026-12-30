'use strict';
// Cópia do jogo da festa para o portfólio: sem ranking, sem selfie e sem chamadas a servidor.
const $ = (id) => document.getElementById(id);
// "Analy e o Trio do Avesso": plataforma 2D em pixel art. Tudo é desenhado com retângulos
// num canvas de 180 px de altura, ampliado pelo CSS. A lógica avança em passos de 1/60 s.
const tela = $('tela');
const g = tela.getContext('2d');

const ALTURA = 180;
const CHAO = 150;
const GRAVIDADE = 0.28;
const IMPULSO = -5.2;
const CORRIDA = 2;
const ARCO = ['#ff8678', '#ffb85c', '#ffd166', '#4fdcc4', '#8aa9f2', '#d98bd0'];

// Cada fase: chão [início, fim], plataformas [x, altura, largura] e rondas [de, até].
// Em "arena" a câmera trava e o vilão aparece.
const FASES = [
  {
    vilao: 'coruja', nome: 'a Coruja do Avesso', vida: 2, arena: 2200,
    ceu: ['#0b1122', '#124a5c', '#1b7f80'], borda: '#4fdcc4', marca: '#1b7f80',
    terreno: [[0, 700], [744, 1400], [1446, 2800]],
    plataformas: [[300, 38, 60], [390, 72, 60], [900, 38, 70], [1230, 38, 60], [1650, 38, 60], [1740, 72, 60]],
    tocos: [[450, 640], [820, 1010], [1500, 1720]],
    mariposas: [[1040, 1180], [1810, 1960], [2010, 2140]],
  },
  {
    vilao: 'aranha', nome: 'a Aranha Novelo', vida: 3, arena: 2900,
    ceu: ['#141031', '#43285f', '#8f3f63'], borda: '#ffb85c', marca: '#8f3f63',
    terreno: [[0, 520], [566, 980], [1028, 1450], [1498, 2000], [2048, 2560], [2606, 3500]],
    plataformas: [
      [220, 38, 60], [700, 38, 60], [790, 72, 60], [1150, 38, 60], [1240, 72, 50], [1330, 38, 50],
      [1700, 38, 70], [2200, 38, 60], [2290, 72, 60], [2380, 38, 60],
    ],
    tocos: [[330, 500], [680, 900], [1130, 1400], [1680, 1850], [2190, 2440]],
    mariposas: [[1540, 1660], [1870, 1960], [2090, 2175], [2660, 2800]],
  },
  {
    vilao: 'geleiao', nome: 'o Geleião', vida: 3, arena: 3600,
    ceu: ['#0d1330', '#24406b', '#4f7f86'], borda: '#d98bd0', marca: '#6d3578',
    terreno: [[0, 620], [664, 1100], [1146, 1700], [1750, 2150], [2196, 2800], [2850, 3300], [3340, 4200]],
    plataformas: [
      [250, 38, 60], [340, 72, 60], [800, 38, 70], [1330, 38, 60], [1420, 72, 70], [1520, 38, 50],
      [1860, 38, 60], [2430, 38, 60], [2520, 72, 60], [2610, 38, 60], [3080, 38, 80], [3190, 72, 50],
    ],
    tocos: [[440, 580], [690, 900], [1320, 1540], [1770, 1960], [2420, 2640], [3090, 3280]],
    mariposas: [[940, 1080], [1170, 1300], [1570, 1690], [2010, 2140], [2220, 2400], [2670, 2790], [2880, 3060], [3390, 3560]],
  },
];
let fase = 0;
// Pontos já garantidos em cada fase vencida. Vencer vale 1000; somam-se 300 por vida que sobrou
// além da última e 10 por segundo abaixo de 2 minutos. No caminho, estrela vale 50 e criatura, 100.
// O mínimo é 3000 e o máximo, 12700.
const pontosFases = [];
const somarFases = () => pontosFases.reduce((a, b) => a + b, 0);
const milhar = (n) => n.toLocaleString('pt-BR');
let { arena: ARENA, terreno: TERRENO, plataformas: PLATAFORMAS } = FASES[0];

const teclas = { esquerda: false, direita: false, abaixar: false };
let largura = 320;
let j = novoJogo();
let rodando = false;
let somLigado = false;
let audio = null;

function novoToco(x, v, de = -Infinity, ate = Infinity) {
  return { voa: false, x, y: CHAO - 17, l: 16, a: 17, v, de, ate };
}
function novaMariposa(x, v, de = -Infinity, ate = Infinity) {
  return { voa: true, x, y: CHAO - 46, l: 20, a: 24, v, de, ate };
}

function novoJogo() {
  const { tocos: TOCOS, mariposas: MARIPOSAS } = FASES[fase];
  ({ arena: ARENA, terreno: TERRENO, plataformas: PLATAFORMAS } = FASES[fase]);
  return {
    t: 0, x: 40, y: CHAO, vx: 0, vy: 0, lado: 1, noChao: true, abaixada: false, seguro: 40,
    vidas: 3, energia: 0, poder: 0, protegida: 0, faiscas: [], vilao: null, fim: null,
    inimigos: [
      ...TOCOS.map(([a, b]) => novoToco(b - 20, -0.5, a, b)),
      ...MARIPOSAS.map(([a, b]) => novaMariposa(b - 24, -0.9, a, b)),
    ],
    estrelas: PLATAFORMAS.map(([x, h, l]) => ({ x: x + l / 2 - 4, y: CHAO - h - 16, l: 9, a: 9 })),
    camera: 0, pontos: 0,
  };
}

function tocar(freq, dur, tipo = 'square', ate = freq) {
  if (!somLigado) return;
  const o = audio.createOscillator();
  const v = audio.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(freq, audio.currentTime);
  o.frequency.exponentialRampToValueAtTime(ate, audio.currentTime + dur);
  v.gain.setValueAtTime(0.05, audio.currentTime);
  v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(v).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + dur);
}

// ---------- Ações ----------
function pular() {
  if (!rodando || !j.noChao) return;
  j.vy = IMPULSO;
  j.noChao = false;
  tocar(260, 0.18, 'square', 520);
}
// Soltar o botão cedo faz um pulo mais baixo.
function soltarPulo() {
  if (j.vy < -2) j.vy = -2;
}
function soltarPoder() {
  if (!rodando || j.energia < 100 || j.poder) return;
  j.poder = 1;
  tocar(300, 0.9, 'triangle', 1200);
}

// ---------- Lógica ----------
const caixaAnaly = () => {
  const a = j.abaixada ? 17 : 33;
  return { x: j.x + 5, y: j.y - a, l: 11, a };
};
const tocam = (a, b) => a.x < b.x + b.l - 2 && a.x + a.l > b.x + 2 && a.y < b.y + b.a - 1 && a.y + a.a > b.y + 1;

function estourar(e, n = 9) {
  for (let i = 0; i < n; i++) {
    j.faiscas.push({ x: e.x + e.l / 2, y: e.y + e.a / 2, vx: Math.random() * 3 - 1.5, vy: -Math.random() * 2.4, v: 34, c: ARCO[i % 6] });
  }
}

// As criaturas que o vilão manda não param de vir, então não valem pontos.
function derrotar(e) {
  if (!e.enviadoPor) j.pontos += 100;
  estourar(e);
}

function perderVida() {
  j.vidas--;
  j.protegida = 100;
  tocar(180, 0.3, 'sawtooth', 70);
  if (!j.vidas) terminar(false);
}

function mover() {
  j.abaixada = teclas.abaixar && j.noChao;
  const quer = (teclas.direita ? 1 : 0) - (teclas.esquerda ? 1 : 0);
  if (quer) j.lado = quer;
  const alvo = quer * (j.abaixada ? CORRIDA / 2 : CORRIDA);
  j.vx += Math.max(-0.22, Math.min(0.22, alvo - j.vx));

  const antes = j.x;
  const [min, max] = j.vilao ? [ARENA, ARENA + largura - (j.vilao.tipo === 'geleiao' ? 134 : 24)] : [0, Infinity];
  j.x = Math.max(min, Math.min(max, j.x + j.vx));
  // A barra enche com o que ela corre, para qualquer lado.
  if (!j.poder) j.energia = Math.min(100, j.energia + Math.abs(j.x - antes) * 0.16);

  const peAntes = j.y;
  j.vy = Math.min(6, j.vy + GRAVIDADE);
  j.y += j.vy;
  j.noChao = false;
  if (j.vy < 0) return;
  const pisa = (x, l) => j.x + 14 > x && j.x + 7 < x + l;
  for (const [de, ate] of TERRENO) {
    if (pisa(de, ate - de) && peAntes <= CHAO && j.y >= CHAO) {
      pousar(CHAO);
      if (j.x > de + 24 && j.x < ate - 50) j.seguro = j.x;
    }
  }
  for (const [x, h, l] of PLATAFORMAS) {
    if (pisa(x, l) && peAntes <= CHAO - h && j.y >= CHAO - h) pousar(CHAO - h);
  }
}
function pousar(y) {
  j.y = y;
  j.vy = 0;
  j.noChao = true;
}

function moverInimigos() {
  for (const e of j.inimigos) {
    e.x += e.v;
    if (e.x < e.de || e.x + e.l > e.ate) e.v = e.x < e.de ? Math.abs(e.v) : -Math.abs(e.v);
  }
  j.inimigos = j.inimigos.filter((e) => e.x > -30 && !(j.vilao && e.x < ARENA - 30));
}

function lutar() {
  const c = j.vilao;
  c.x += (ARENA + largura - 42 - c.x) * 0.04;
  if (c.dor) c.dor--;
  if (c.vida > 0 && --c.proximo <= 0) {
    c.voa = !c.voa;
    // O Geleião cospe da boca; os outros mandam os ajudantes pela beirada.
    const x = c.tipo === 'geleiao' ? c.x - 50 : ARENA + largura;
    const e = c.voa ? novaMariposa(x, -1.5) : novoToco(x, -1.4);
    e.enviadoPor = c.tipo;
    j.inimigos.push(e);
    c.proximo = 105 + Math.random() * 45;
  }
}

function moverPoder() {
  j.poder++;
  j.energia = Math.max(0, 100 - j.poder * 0.9);
  const raio = j.poder * 4;
  const dentro = (x, y) => Math.hypot(x - j.x - 12, y - j.y + 30) < raio;
  j.inimigos = j.inimigos.filter((e) => {
    // Só o que está na tela
    if (e.x > j.camera + largura || e.x + e.l < j.camera || !dentro(e.x + e.l / 2, e.y + e.a / 2)) return true;
    derrotar(e);
    return false;
  });
  const c = j.vilao;
  if (c && !j.acertou && (c.tipo === 'geleiao' ? dentro(c.x - 30, CHAO - 40) : dentro(c.x, 50))) {
    j.acertou = true;
    c.vida--;
    c.dor = 50;
    estourar({ x: c.x - 20, y: c.tipo === 'geleiao' ? CHAO - 60 : 45, l: 20, a: 20 }, 18);
    tocar(420, 0.4, 'sawtooth', 90);
  }
  if (!j.energia) {
    j.poder = 0;
    j.acertou = false;
    if (c && c.vida <= 0) terminar(true);
  }
}

function passo() {
  j.t++;
  mover();
  if (j.y > ALTURA + 40) {
    Object.assign(j, { x: j.seguro, y: CHAO, vx: 0, vy: 0, noChao: true });
    perderVida();
    if (!rodando) return;
  }
  if (!j.vilao && j.x > ARENA + 30) {
    const { vilao: tipo, vida } = FASES[fase];
    j.vilao = { tipo, vida, max: vida, x: ARENA + largura + 50, dor: 0, proximo: 120, voa: false };
    j.inimigos = [];
  }
  moverInimigos();
  if (j.vilao) lutar();
  if (j.poder) moverPoder();
  if (!rodando) return;

  j.estrelas = j.estrelas.filter((e) => {
    if (!tocam(caixaAnaly(), { x: e.x - 3, y: e.y - 3, l: 15, a: 15 })) return true;
    if (!j.poder) j.energia = Math.min(100, j.energia + 15);
    j.pontos += 50;
    estourar(e, 5);
    tocar(700, 0.15, 'triangle', 1100);
    return false;
  });

  if (j.protegida) j.protegida--;
  else if (!j.poder) {
    const e = j.inimigos.find((i) => tocam(caixaAnaly(), i));
    if (e && j.vy > 0.5 && j.y < e.y + 9) {
      // Caiu em cima: desfaz a criatura e quica.
      j.inimigos.splice(j.inimigos.indexOf(e), 1);
      derrotar(e);
      j.vy = -3.6;
      tocar(330, 0.12, 'square', 200);
    } else if (e) perderVida();
  }

  for (const f of j.faiscas) { f.x += f.vx; f.y += f.vy; f.vy += 0.12; f.v--; }
  j.faiscas = j.faiscas.filter((f) => f.v > 0);

  const alvo = Math.max(0, Math.min(ARENA, j.vilao ? ARENA : j.x - largura * 0.38));
  j.camera += (alvo - j.camera) * 0.15;
}

function terminar(venceu) {
  rodando = false;
  j.fim = venceu ? 'venceu' : 'perdeu';
  const { nome } = FASES[fase];
  const ultima = fase === FASES.length - 1;
  if (venceu) {
    pontosFases[fase] = j.pontos + 1000 + (j.vidas - 1) * 300 + Math.max(0, 120 - Math.ceil(j.t / 60)) * 10;
  }
  if (venceu && ultima) {
    aviso('Analy venceu o Trio do Avesso!', `Você fez ${milhar(somarFases())} pontos!`, 'Jogar de novo', 0);
  } else if (venceu) {
    aviso(`Analy venceu ${nome}!`, `${milhar(somarFases())} pontos até aqui. Na fase ${fase + 2} espera ${FASES[fase + 1].nome}.`, `Ir para a fase ${fase + 2}`, fase + 1);
  } else {
    aviso('Quase!', j.vilao
      ? `Você chegou até ${nome}! Corra na arena para encher a barra.`
      : `Faltavam ${faltam()} metros para chegar até ${nome}.`, `Tentar a fase ${fase + 1} de novo`, fase);
  }
  if (venceu) tocar(520, 0.8, 'triangle', 1040);
}
let proximaFase = 0;
function aviso(titulo, texto, botao, proxima) {
  $('jogo-titulo').textContent = titulo;
  $('jogo-texto').textContent = texto;
  $('jogar').textContent = botao;
  proximaFase = proxima;
  $('painel-jogo').hidden = false;
}
const faltam = () => Math.max(1, Math.ceil((ARENA + 30 - j.x) / 10));

// ---------- Desenho ----------
const r = (c, x, y, l, a) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.ceil(l), a); };

function cenario() {
  const { ceu: tons, borda, marca } = FASES[fase];
  const ceu = g.createLinearGradient(0, 0, 0, CHAO);
  ceu.addColorStop(0, tons[0]);
  ceu.addColorStop(0.55, tons[1]);
  ceu.addColorStop(1, tons[2]);
  g.fillStyle = ceu;
  g.fillRect(0, 0, largura, ALTURA);

  const cam = j.camera;
  // A floresta e as casas crescem do teto, de cabeça para baixo.
  r('#0b1122', 0, 0, largura, 8);
  for (let i = Math.floor((cam * 0.3) / 46) - 1; i * 46 - cam * 0.3 < largura; i++) {
    const x = i * 46 - cam * 0.3;
    const h = 34 + ((i + 9) * 37) % 29;
    if ((i + 7) % 7 === 3) {
      r('#0b1122', x, 0, 32, 30);
      for (let k = 0; k < 8; k++) r('#0b1122', x + k * 2, 30 + k * 2, 32 - k * 4, 2);
      r(borda, x + 6, 14, 6, 7);
      r(borda, x + 20, 14, 6, 7);
    } else {
      for (let k = 0; k < h; k += 3) {
        const m = (13 - (k % 15) * 0.6) * (1 - k / h);
        r('#0b1122', x + 15 - m, 6 + k, Math.max(2, m * 2), 3);
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = ((i * 53 - cam * (0.4 + (i % 3) * 0.12)) % largura + largura) % largura;
    r('#8fd9cf', x, 24 + (i * 41) % 112 + Math.sin(j.t / 40 + i) * 4, i % 4 ? 1 : 2, i % 4 ? 1 : 2);
  }
  for (const [de, ate] of TERRENO) {
    if (ate < cam || de > cam + largura) continue;
    r('#0b1122', de - cam, CHAO, ate - de, ALTURA - CHAO);
    r(borda, de - cam, CHAO, ate - de, 2);
    for (let x = de + 6; x < ate - 12; x += 24) {
      r(marca, x - cam, CHAO + 6 + ((x - de) / 24 % 2 | 0) * 9, 9, 2);
    }
  }
  for (const [x, h, l] of PLATAFORMAS) {
    r('#0b1122', x - cam, CHAO - h, l, 8);
    r('#ffc266', x - cam, CHAO - h, l, 2);
    for (let k = 6; k < l - 4; k += 14) r('#0b1122', x - cam + k, CHAO - h + 8, 4, 3 + (k % 3) * 2);
  }
}

function estrela(e) {
  const y = e.y + Math.sin(j.t / 18 + e.x) * 2;
  r('#ffd166', e.x + 3, y, 3, 9);
  r('#ffd166', e.x, y + 3, 9, 3);
  r('#fff4cf', e.x + 3, y + 3, 3, 3);
}

function analy() {
  if (j.protegida && Math.floor(j.protegida / 10) % 2) g.globalAlpha = 0.45;
  const pele = '#d99a72', cabelo = '#4a2a22', cabelo2 = '#6b4031', rosa = '#ff9fc6', tule = '#ffd9e8', forte = '#f0588f';
  // Desenhada virada para a direita, a partir de x = 0; quem chama posiciona e espelha.
  const x = 0;
  const chao = Math.round(j.y);
  const baixa = j.abaixada;
  const p = !j.noChao ? 1 : Math.abs(j.vx) < 0.3 ? 3 : Math.floor(j.t / 5) % 4;
  const s = p % 2; // balanço do cabelo
  const c = baixa ? chao - 23 : chao - 37; // topo da cabeça
  const hx = baixa ? 5 : 0;

  if (!baixa) {
    // pernas correndo e sapatilhas
    const passos = [[6, 0, 14, -3], [8, -1, 12, 0], [12, -3, 7, 0], [10, 0, 10, -1]][p];
    r(pele, x + passos[0], chao - 9 + passos[1], 3, 7);
    r(forte, x + passos[0], chao - 2 + passos[1], 5, 2);
    r(pele, x + passos[2], chao - 9 + passos[3], 3, 7);
    r(forte, x + passos[2], chao - 2 + passos[3], 5, 2);
  } else {
    r(pele, x + 12, chao - 4, 6, 2);
    r(forte, x + 17, chao - 3, 4, 3);
  }
  // cachos
  r(cabelo, x + hx + 1, c + 7, 13, 13);
  r(cabelo, x + hx - 1 - s, c + 10, 4, 9);
  r(cabelo2, x + hx + 1 - s, c + 12, 2, 3);
  r(cabelo2, x + hx + 4, c + 17 + s, 3, 3);
  r(cabelo, x + hx - s, c + 18, 5, 4);
  if (!baixa) {
    // blusa, babado arco-íris e braço
    r(rosa, x + 7, c + 17, 8, 7);
    ARCO.forEach((cor, i) => r(cor, x + 6 + i * 1.6, c + 17, 2, 2));
    r(pele, x + 9 + (p < 2 ? 2 : -2), c + 19, 3, 5);
    // tutu
    r(rosa, x + 6, c + 23, 10, 1);
    r(tule, x + 4, c + 24, 14, 2);
    r('#fff0f6', x + 2 - s, c + 26, 18, 2);
    r(tule, x + 3, c + 28, 15 + s, 1);
  } else {
    r(tule, x - 1, chao - 8, 14, 3);
    r('#fff0f6', x - 3, chao - 5, 16, 3);
    r(rosa, x + 7, chao - 9, 8, 4);
  }
  // rosto
  r(pele, x + hx + 7, c + 8, 10, 9);
  r(cabelo, x + hx + 6, c + 7, 9, 2);
  r('#2a1614', x + hx + 14, c + 11, 1, 2);
  r('#f28b8b', x + hx + 12, c + 14, 2, 1);
  r('#a83a55', x + hx + 14, c + 15, 2, 1);
  // tiara de unicórnio
  r(forte, x + hx + 5, c + 6, 11, 1);
  r(forte, x + hx + 5, c + 3, 3, 3);
  r('#ffffff', x + hx + 6, c + 4, 1, 2);
  r('#ffd166', x + hx + 11, c + 3, 3, 3);
  r('#ffe7a8', x + hx + 12, c, 1, 3);
  g.globalAlpha = 1;
}

// Toco: um cepo que anda sobre as raízes, com um olho de lanterna.
function toco(e) {
  const p = Math.floor(j.t / 7) % 2;
  r('#5a3a4a', e.x + 2, e.y + 2, 12, 11);
  r('#8a5a63', e.x + 1, e.y, 14, 3);
  r('#d9a08a', e.x + 4, e.y + 1, 8, 1);
  r('#3a2434', e.x + 11, e.y + 5, 2, 7);
  r('#0b1122', e.x + 3, e.y + 5, 6, 5);
  r('#ffc266', e.x + 4, e.y + 6, 3, 3);
  r('#5a3a4a', e.x + (p ? 0 : 2), e.y + 13, 3, 4);
  r('#5a3a4a', e.x + 7, e.y + 13, 3, p ? 3 : 4);
  r('#5a3a4a', e.x + (p ? 13 : 11), e.y + 13, 3, 4);
}

// Mariposa de Fumaça
function mariposa(e) {
  const p = Math.floor(j.t / 6) % 2;
  const y = e.y + 11 + Math.round(Math.sin(j.t / 9));
  if (p) {
    r('#b095ee', e.x + 6, y - 5, 5, 5); r('#b095ee', e.x + 8, y - 9, 6, 6);
    r('#8673c4', e.x + 12, y - 6, 5, 6); r('#fff0c9', e.x + 10, y - 7, 2, 2);
  } else {
    r('#b095ee', e.x + 5, y + 3, 6, 5); r('#b095ee', e.x + 7, y + 7, 5, 4);
    r('#8673c4', e.x + 12, y + 3, 5, 5); r('#fff0c9', e.x + 7, y + 5, 2, 2);
  }
  r('#2b2a5e', e.x + 3, y, 14, 3);
  r('#54468a', e.x + 1, y - 1, 4, 4);
  r('#ff8678', e.x + 1, y, 1, 1);
  r('#d9c8ff', e.x, y - 4, 1, 3); r('#d9c8ff', e.x + 3, y - 4, 1, 3);
  r('#6f7fb0', e.x + 19, y + 1, 3, 2);
  r('#4d5c8c', e.x + 23, y + p, 2, 2);
}

// Coruja do Avesso: pendurada no teto, com olhos de relógio e a coroa virada para o chão.
function coruja() {
  const c = j.vilao;
  const x = c.x - 30 + (c.dor ? Math.sin(c.dor) * 3 : 0);
  const y = 10 + Math.sin(j.t / 30) * 3;
  const corpo = c.dor ? '#8f7cc0' : '#54468a';
  r('#ffc266', x + 14, 6, 4, y);
  r('#ffc266', x + 42, 6, 4, y);
  r(corpo, x + 6, y + 4, 48, 52);
  r(corpo, x, y + 12, 60, 28);
  r('#7563ad', x + 16, y + 8, 28, 16);
  for (let i = 0; i < 3; i++) r('#b3a3e0', x + 19 + i * 9, y + 11 + (i % 2) * 5, 4, 3);
  for (const o of [10, 34]) {
    r('#f6eede', x + o, y + 28, 16, 16);
    r('#1b7f80', x + o + 2, y + 30, 12, 12);
    const a = j.t / (o === 10 ? 14 : 40);
    for (let k = 0; k < 6; k++) r('#f6eede', x + o + 7 + Math.cos(a) * k, y + 35 + Math.sin(a) * k, 2, 2);
  }
  r('#ffc266', x + 27, y + 40, 6, 5);
  r('#ffc266', x + 14, y + 56, 32, 4);
  for (let i = 0; i < 3; i++) r('#ffc266', x + 14 + i * 14, y + 60, 4, 6);
  forca(c.x, y + 72);
}

// Aranha Novelo: corpo de novelo de lã, patas de meia listrada e olhos de botão.
function aranha() {
  const c = j.vilao;
  const x = c.x + (c.dor ? Math.sin(c.dor) * 3 : 0);
  const y = 46 + Math.sin(j.t / 30) * 5;
  r('#ffd166', x - 1, 0, 2, y - 18);
  for (const lado of [-1, 1]) {
    for (let p = 0; p < 4; p++) {
      const mexe = Math.sin(j.t / 12 + p * 1.7 + lado) * 2;
      for (let k = 0; k < 8; k++) {
        const px = x + lado * (15 + k * 2.6);
        const py = y - 10 + p * 8 - Math.sin((k / 7) * Math.PI) * (13 - p * 3) + k * (p - 0.5) * 1.1 + mexe * (k / 7);
        r(k % 2 ? '#f6eede' : '#4fdcc4', px - 2, py, 4, 4);
      }
    }
  }
  novelo(x, y, 18, c.dor ? '#ffb3a8' : '#f0806e');
  for (const [ox, oy, t] of [[-12, 1, 8], [4, 1, 8], [-6, -7, 5], [2, -7, 5]]) {
    r('#f6eede', x + ox, y + oy, t, t);
    r('#2b2a5e', x + ox + 2, y + oy + 2, t - 4, t - 4);
  }
  r('#2b2a5e', x - 5, y + 12, 10, 1);
  for (let k = -4; k <= 4; k += 4) r('#2b2a5e', x + k, y + 11, 1, 3);
  forca(c.x, y + 36);
}
function novelo(x, y, raio, cor) {
  for (let k = -raio; k < raio; k += 2) {
    const m = Math.sqrt(raio * raio - (k + 1) * (k + 1));
    r(cor, x - m, y + k, m * 2, 2);
  }
  const n = raio / 2;
  for (let f = 0; f < 4; f++) {
    for (let k = -n; k <= n; k += 2) r('#c45468', x + k + (f - 1.6) * raio * 0.28, y - n + f * raio * 0.17 - k * 0.45, 2, 1);
  }
}

// Quantos Pulsos o vilão ainda aguenta
function forca(x, y) {
  const { vida, max } = j.vilao;
  for (let v = 0; v < max; v++) r(v < vida ? '#ff7f9e' : '#46547a', x + (v - max / 2) * 10 + 2, y, 6, 4);
}

function bolaDeLa(e) {
  novelo(e.x + 8, e.y + 9 + Math.floor(j.t / 6) % 2, 8, '#f0806e');
  r('#c45468', e.x + 15, e.y + 14, 7, 1);
}
// Carretel voador, com a agulha na frente
function carretel(e) {
  const y = e.y + 5 + Math.round(Math.sin(j.t / 9));
  r('#f6eede', e.x, y + 6, 6, 1);
  r('#ffd166', e.x + 5, y, 3, 14);
  r('#4fdcc4', e.x + 8, y + 2, 7, 10);
  for (let k = 0; k < 10; k += 3) r('#1b7f80', e.x + 8, y + 3 + k, 7, 1);
  r('#ffd166', e.x + 15, y, 3, 14);
}

// Geleião: gelatina torta e gigante, com olhos em hastes e coisas perdidas boiando dentro.
function geleiao() {
  const c = j.vilao;
  const x = c.x + (c.dor ? Math.sin(c.dor) * 3 : 0);
  // Achata um pouco antes de cuspir: é o aviso do ataque.
  const vaiCuspir = c.vida > 0 && c.proximo < 32;
  const alto = (vaiCuspir ? 56 : 68) + Math.round(Math.sin(j.t / 22) * 2);
  const cor = c.dor ? '#e59ad6' : '#9b4f9f';
  for (let k = 0; k < alto; k += 2) {
    const f = k / alto; // 0 no topo, 1 no chão
    const m = (vaiCuspir ? 44 : 40) * Math.pow(f, 0.42) + Math.sin(k / 7 + j.t / 25) * 2;
    const torto = (1 - f) * 7;
    r(cor, x - m + torto, CHAO - alto + k, m * 2, 2);
    r('#c777c2', x - m + torto, CHAO - alto + k, 3, 2);
    r('#6d3578', x + m + torto - 5, CHAO - alto + k, 5, 2);
  }
  // Pingos na base
  for (let p = 0; p < 5; p++) r(cor, x - 46 + p * 21, CHAO - 3, 9, 3 + (p % 2) * 4);
  // Chave, meia e relógio boiando
  const b = Math.sin(j.t / 28) * 3;
  r('#ffd166', x - 24, CHAO - 22 + b, 5, 5); r(cor, x - 23, CHAO - 21 + b, 2, 2);
  r('#ffd166', x - 19, CHAO - 20 + b, 9, 2); r('#ffd166', x - 13, CHAO - 18 + b, 2, 2);
  r('#4fdcc4', x + 14, CHAO - 32 - b, 5, 9); r('#4fdcc4', x + 14, CHAO - 25 - b, 9, 4); r('#f6eede', x + 14, CHAO - 32 - b, 5, 2);
  r('#f6eede', x + 2, CHAO - 14 - b, 8, 8); r('#2b2a5e', x + 5, CHAO - 12 - b, 1, 3); r('#2b2a5e', x + 5, CHAO - 10 - b, 3, 1);
  // Boca larga, que abre no ataque
  r('#4a2057', x - 26, CHAO - alto + 32, 30, vaiCuspir ? 9 : 3);
  r('#4a2057', x - 28, CHAO - alto + 30, 3, 3);
  // Três olhos em hastes de alturas diferentes
  for (const [ox, h, t] of [[-20, 9, 9], [-2, 17, 11], [17, 6, 7]]) {
    const y = CHAO - alto - h + Math.sin(j.t / 17 + ox) * 2;
    r(cor, x + ox + t / 2 - 1, y + t, 4, h + 12);
    r('#f6eede', x + ox, y, t, t);
    r('#2b2a5e', x + ox + 1, y + t / 2 - 1, 3, 4);
  }
  forca(c.x, CHAO - alto - 34);
}

function bolaDeGeleia(e) {
  const p = Math.floor(j.t / 6) % 2;
  r('#c777c2', e.x + 2, e.y + 1 + p, 12, 16 - p);
  r('#9b4f9f', e.x, e.y + 5 + p, 16, 12 - p);
  r('#f3c4ec', e.x + 3, e.y + 4 + p, 3, 3);
  r('#ffd166', e.x + 9, e.y + 9, 3, 3);
}

function bolha(e) {
  const y = e.y + 3 + Math.round(Math.sin(j.t / 9));
  r('#c777c2', e.x + 4, y, 12, 18);
  r('#c777c2', e.x + 1, y + 3, 18, 12);
  r('#6d3578', e.x + 4, y + 3, 12, 12);
  r('#f6eede', e.x + 4, y + 3, 4, 3);
  r('#4fdcc4', e.x + 9, y + 8, 4, 4);
}

// Pulso Arco-Íris: anéis que saem do chifre.
function pulso() {
  if (!j.poder) return;
  g.lineWidth = 4;
  g.globalAlpha = Math.max(0, 0.85 - j.poder / 130);
  ARCO.forEach((cor, i) => {
    const raio = j.poder * 4 - i * 6;
    if (raio <= 0) return;
    g.strokeStyle = cor;
    g.beginPath();
    g.arc(Math.round(j.x - j.camera) + 12, j.y - 30, raio, 0, Math.PI * 2);
    g.stroke();
  });
  g.globalAlpha = 1;
}

// Quem cada vilão manda por cima (abaixar) e por baixo (pular)
const VILOES = {
  coruja: { desenha: coruja, alto: mariposa, baixo: toco },
  aranha: { desenha: aranha, alto: carretel, baixo: bolaDeLa },
  geleiao: { desenha: geleiao, alto: bolha, baixo: bolaDeGeleia },
};

function virar(e, fn) {
  g.save();
  if (e.v > 0) { g.translate(Math.round(e.x) * 2 + e.l, 0); g.scale(-1, 1); }
  fn(e);
  g.restore();
}

function desenhar() {
  cenario();
  g.save();
  g.translate(-Math.round(j.camera), 0);
  j.estrelas.forEach(estrela);
  if (j.vilao) VILOES[j.vilao.tipo].desenha();
  for (const e of j.inimigos) virar(e, VILOES[e.enviadoPor || 'coruja'][e.voa ? 'alto' : 'baixo']);
  g.restore();
  pulso();
  g.save();
  const x = Math.round(j.x - j.camera);
  g.translate(j.lado > 0 ? x : x + 21, 0);
  g.scale(j.lado, 1);
  analy();
  g.restore();
  for (const f of j.faiscas) r(f.c, f.x - j.camera, f.y, 2, 2);
}

let placarAnterior = '';
function placar() {
  $('energia').style.transform = `scaleX(${j.energia / 100})`;
  const cheia = j.energia >= 100 && !j.poder;
  const pontos = `${milhar(j.fim === 'venceu' ? somarFases() : somarFases() + j.pontos)} pts`;
  const onde = `Fase ${fase + 1}: ${j.vilao ? 'vilão!' : `${faltam()} m`}\n${pontos}`;
  const agora = `${j.vidas} ${cheia} ${onde}`;
  if (agora === placarAnterior) return;
  placarAnterior = agora;
  $('barra-energia').classList.toggle('cheia', cheia);
  $('rotulo-energia').textContent = cheia ? 'Pulso pronto!' : 'Pulso Arco-Íris';
  $('b-poder').disabled = !cheia;
  $('distancia').textContent = onde;
  $('vidas').setAttribute('aria-label', `${j.vidas} vidas`);
  $('vidas').replaceChildren(...[0, 1, 2].map((i) => {
    const el = document.createElement('i');
    if (i >= j.vidas) el.className = 'perdida';
    return el;
  }));
}

// ---------- Laço ----------
let anterior = 0;
let sobra = 0;
function quadro(agora) {
  sobra += Math.min(agora - anterior, 100);
  anterior = agora;
  while (sobra >= 1000 / 60) {
    if (rodando) passo();
    sobra -= 1000 / 60;
  }
  desenhar();
  placar();
  requestAnimationFrame(quadro);
}

function comecar(qual) {
  fase = qual;
  pontosFases.length = fase;
  j = novoJogo();
  soltarTudo();
  rodando = true;
  $('painel-jogo').hidden = true;
  $('jogar').blur();
}
function soltarTudo() {
  teclas.esquerda = teclas.direita = teclas.abaixar = false;
}

function ajustar() {
  // Durante a luta a arena não muda de tamanho.
  if (j.vilao && rodando) return;
  largura = innerWidth < innerHeight ? 240 : 320;
  if (tela.width !== largura) tela.width = largura;
}

// ---------- Comandos ----------
const DIRECOES = { ArrowLeft: 'esquerda', a: 'esquerda', ArrowRight: 'direita', d: 'direita', ArrowDown: 'abaixar', s: 'abaixar' };
const PULOS = ['ArrowUp', ' ', 'w'];
const nomeDa = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

$('jogar').addEventListener('click', () => comecar(proximaFase));
addEventListener('resize', ajustar);
addEventListener('blur', soltarTudo);
addEventListener('keydown', (e) => {
  if (!rodando || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = nomeDa(e);
  if (DIRECOES[k] || PULOS.includes(k)) e.preventDefault();
  if (e.repeat) return;
  if (DIRECOES[k]) teclas[DIRECOES[k]] = true;
  if (PULOS.includes(k)) pular();
  if (k === 'x') soltarPoder();
});
addEventListener('keyup', (e) => {
  const k = nomeDa(e);
  if (DIRECOES[k]) teclas[DIRECOES[k]] = false;
  if (PULOS.includes(k)) soltarPulo();
});

function segurar(id, aoApertar, aoSoltar) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); aoApertar(); });
  b.addEventListener('pointerup', aoSoltar);
  b.addEventListener('pointercancel', aoSoltar);
}
for (const d of ['esquerda', 'direita', 'abaixar']) {
  segurar(`b-${d}`, () => { teclas[d] = true; }, () => { teclas[d] = false; });
}
segurar('b-pular', pular, soltarPulo);
$('b-poder').addEventListener('pointerdown', soltarPoder);
document.querySelector('.comandos').addEventListener('contextmenu', (e) => e.preventDefault());
$('som').addEventListener('click', () => {
  audio = audio || new AudioContext();
  audio.resume();
  somLigado = !somLigado;
  $('som').textContent = `Som: ${somLigado ? 'ligado' : 'desligado'}`;
});

ajustar();
requestAnimationFrame((t) => { anterior = t; quadro(t); });
