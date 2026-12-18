// Lê o feed RSS do Medium e gera data/medium-posts.json para a seção "Artigos".
// Uso: MEDIUM_USER=seu-usuario node scripts/medium-feed.mjs [arquivo-rss-local]
// Sem dependências: roda com o Node do GitHub Actions.
import { readFile, writeFile } from "node:fs/promises";

const USER = (process.env.MEDIUM_USER || "").replace(/^@/, "").trim();
const OUT = new URL("../data/medium-posts.json", import.meta.url);
const MAX_POSTS = 10; // o feed do Medium traz só os 10 mais recentes
const MAX_HISTORY = 100; // o JSON guarda os antigos que saem do feed
const SUMMARY_LEN = 220;

const decode = (s) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? m[1].trim() : "";
};
const tags = (xml, name) =>
  [...xml.matchAll(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "g"))].map((m) => decode(m[1]).trim());

const toText = (html) =>
  decode(html
    .replace(/<figure[\s\S]*?<\/figure>/gi, " ")
    .replace(/<(h[1-6]|pre|blockquote)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ").trim();

const summarize = (text) => {
  if (text.length <= SUMMARY_LEN) return text;
  const cut = text.slice(0, SUMMARY_LEN);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (end > 120) return cut.slice(0, end + 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,.;:—-]+$/, "") + "…";
};

function parse(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, MAX_POSTS).map(([, item]) => {
    const html = decode(tag(item, "content:encoded") || tag(item, "description"));
    const text = toText(html);
    const img = html.match(/<img[^>]+src="([^"]+)"/i);
    const link = decode(tag(item, "link")).split("?")[0];
    const date = new Date(tag(item, "pubDate"));
    return {
      title: decode(tag(item, "title")),
      link,
      date: isNaN(date) ? null : date.toISOString(),
      summary: summarize(text),
      image: img && !/stat\?event=/.test(img[1]) ? img[1] : null,
      readingMinutes: Math.max(1, Math.round(text.split(" ").length / 220)),
      tags: tags(item, "category").slice(0, 4),
    };
  }).filter((p) => p.title && p.link);
}

async function main() {
  let xml;
  if (process.argv[2]) {
    xml = await readFile(process.argv[2], "utf8");
  } else {
    if (!USER) throw new Error("Defina MEDIUM_USER com o usuário do Medium.");
    const url = `https://medium.com/feed/@${encodeURIComponent(USER)}`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (site-feed-sync)", Accept: "application/rss+xml, text/xml" } });
    if (!res.ok) throw new Error(`Feed respondeu ${res.status} em ${url}`);
    xml = await res.text();
  }
  const fresh = parse(xml);
  if (!fresh.length && !process.argv[2]) throw new Error("Feed sem posts; arquivo atual mantido.");
  let old = "";
  try { old = await readFile(OUT, "utf8"); } catch { /* primeiro uso */ }
  let previous = [];
  try { previous = JSON.parse(old).posts || []; } catch { /* arquivo vazio ou inválido */ }
  const seen = new Set(fresh.map((p) => p.link));
  const posts = [...fresh, ...previous.filter((p) => p.link && !seen.has(p.link))]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, MAX_HISTORY);
  const data = { profile: USER ? `https://medium.com/@${USER}` : null, posts };
  const json = JSON.stringify(data, null, 2) + "\n";
  if (old === json) return console.log("Sem mudanças nos posts.");
  await writeFile(OUT, json);
  console.log(`${posts.length} posts gravados em data/medium-posts.json`);
}

main().catch((e) => {
  // Não derruba o site: se o Medium falhar, o JSON anterior continua publicado.
  console.warn(`::warning::${e.message}`);
});
