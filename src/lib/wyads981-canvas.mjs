// 9.8.1 — desenho do cartaz de um jogador (canvas 2D).
//
// O mesmo desenho serve a pré-visualização na app WyAds e a textura que aparece
// no ecrã LED / cartaz da cidade. Sem DOM próprio: recebe o contexto, o tamanho
// e a campanha — por isso é testável e não duplica código.

import { CORES981, FILTROS981 } from "./wyads981.mjs";

/** Filtro da cidade em CSS, para a fotografia. */
export function filtroCss981(id) {
  const f = FILTROS981.find((x) => x.id === id);
  if (!f) return "none";
  return `saturate(${f.sat}) brightness(${f.brilho}) hue-rotate(${f.matiz}deg)`;
}

/** Cabe o texto no espaço, cortando com reticências. */
export function cortar981(g, texto, max) {
  let t = String(texto ?? "");
  if (g.measureText(t).width <= max) return t;
  while (t.length > 1 && g.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

/** Desenha o cartaz inteiro. `imagem` é uma HTMLImageElement já carregada (ou null). */
export function pintarCartaz981(g, w, h, campanha, imagem = null) {
  const cor = CORES981.find((c) => c.id === campanha?.cor) ?? CORES981[0];
  const texto = cor.texto;
  // fundo
  const grd = g.createLinearGradient(0, 0, w, h);
  grd.addColorStop(0, cor.fundo);
  grd.addColorStop(1, "rgba(0,0,0,.55)");
  g.fillStyle = grd;
  g.fillRect(0, 0, w, h);

  // fotografia do jogo (recorte «cover», com o filtro da cidade)
  if (imagem && imagem.complete && imagem.naturalWidth > 0) {
    const razao = Math.max(w / imagem.naturalWidth, h / imagem.naturalHeight);
    const lw = imagem.naturalWidth * razao, lh = imagem.naturalHeight * razao;
    // recorte: 0 = topo · 0,5 = centro · 1 = base (o jogador escolhe na app)
    const foco = Math.max(0, Math.min(1, Number(campanha?.recorte ?? 0.5)));
    g.save();
    g.filter = filtroCss981(campanha?.filtro);
    g.drawImage(imagem, (w - lw) / 2, (h - lh) * foco, lw, lh);
    g.restore();
    const veu = g.createLinearGradient(0, h * 0.25, 0, h);
    veu.addColorStop(0, "rgba(0,0,0,.15)");
    veu.addColorStop(1, "rgba(0,0,0,.82)");
    g.fillStyle = veu;
    g.fillRect(0, h * 0.25, w, h * 0.75);
  }

  // faixa de topo
  g.fillStyle = "rgba(0,0,0,.45)";
  g.fillRect(0, 0, w, Math.round(h * 0.11));
  g.fillStyle = "#e5e7eb";
  g.font = `bold ${Math.max(9, Math.round(h * 0.05))}px system-ui, sans-serif`;
  g.textBaseline = "middle";
  g.fillText("PUBLICIDADE", 12, Math.round(h * 0.055));
  g.textAlign = "right";
  g.fillText(String(campanha?.negocio || "WyAds").slice(0, 22), w - 12, Math.round(h * 0.055));
  g.textAlign = "left";

  // ícone + texto
  const temFoto = Boolean(imagem);
  const iconeY = temFoto ? h * 0.5 : h * 0.66;
  g.font = `${Math.round(h * (temFoto ? 0.2 : 0.42))}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  g.textBaseline = "alphabetic";
  g.fillText(campanha?.icone || "📣", 16, iconeY);

  const x = Math.round(w * (temFoto ? 0.08 : 0.32));
  const yTitulo = temFoto ? h * 0.68 : h * 0.46;
  g.fillStyle = texto;
  g.font = `bold ${Math.round(h * (temFoto ? 0.11 : 0.13))}px system-ui, sans-serif`;
  g.fillText(cortar981(g, campanha?.titulo, w - x - 14), x, yTitulo);
  g.fillStyle = "rgba(255,255,255,.9)";
  g.font = `${Math.round(h * 0.078)}px system-ui, sans-serif`;
  g.fillText(cortar981(g, campanha?.slogan, w - x - 14), x, yTitulo + h * 0.14);

  if (campanha?.emoji) {
    g.font = `${Math.round(h * 0.14)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    g.textAlign = "right";
    g.fillText(campanha.emoji, w - 14, h * 0.34);
    g.textAlign = "left";
  }

  // rodapé
  g.fillStyle = "rgba(0,0,0,.4)";
  g.fillRect(0, h - Math.round(h * 0.09), w, Math.round(h * 0.09));
  g.fillStyle = "#fde68a";
  g.font = `bold ${Math.max(8, Math.round(h * 0.045))}px system-ui, sans-serif`;
  g.textBaseline = "middle";
  g.fillText(`WyAds · ${String(campanha?.donoNome || "cidadão").slice(0, 20)}`, 12, h - Math.round(h * 0.045));
  return g;
}
