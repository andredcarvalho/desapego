const $ = s => document.querySelector(s);
// minimumFractionDigits evita erro em navegadores antigos
const reais = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0, maximumFractionDigits: 0 });
const semAcento = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const porId = id => PRODUTOS.find(x => x.id === id);
const filtro = { categoria: "Todos", ordem: "maior", video: false };
let rolagem = 0;        // posição da lista, para voltar ao mesmo ponto
let naLista = false;

// ----- Preços -----
// "conjunto" é o tamanho do conjunto com desconto; "quantidade" é o que ainda resta
const valorItem = (p, qtd) => p.conjunto && qtd !== p.conjunto ? p.unidade * qtd : p.preco;
const precoDe = p => valorItem(p, p.quantidade);
// "De R$ X por R$ Y": o "por" é o preço atual
const precoDePor = (p, classe) => {
  const por = precoDe(p);
  const de = p.vendido ? "" : `<s class="de">De ${reais(Math.round(por * (1 + ACRESCIMO_DE)))}</s>`;
  return `<div class="${classe}">${de}<strong>${p.vendido ? "" : "<small>por</small> "}${reais(por)}</strong></div>`;
};
const tituloDe = p => p.quantidade ? `${p.titulo} (${p.quantidade} un.)` : p.titulo;
const nomeItem = (p, qtd) => p.quantidade ? `${p.titulo} - ${qtd} un.` : p.titulo;

// ----- Carrinho: guarda { id: quantidade } no navegador do comprador -----
let carrinho = {};
function carregarCarrinho() {
  try { carrinho = JSON.parse(localStorage.getItem("carrinho")) || {}; } catch { carrinho = {}; }
  // Descarta anúncios que saíram do ar ou já foram vendidos
  for (const id in carrinho) {
    const p = porId(id);
    if (!p || p.vendido) delete carrinho[id];
    else carrinho[id] = Math.min(Math.max(1, carrinho[id] | 0), p.quantidade || 1);
  }
}
function atualizarContador() {
  const n = Object.keys(carrinho).length;
  $("#total-itens").textContent = n;
  $("#link-carrinho").setAttribute("aria-label", `Carrinho: ${n} ${n === 1 ? "item" : "itens"}`);
}
function salvarCarrinho() {
  try { localStorage.setItem("carrinho", JSON.stringify(carrinho)); } catch {}
  atualizarContador();
}

const textoBotao = id => id in carrinho ? "✓ No carrinho (remover)" : "+ Adicionar ao carrinho";
function botaoCarrinho(p) {
  if (p.vendido) return "";
  return `<button class="add ${p.id in carrinho ? "dentro" : ""}" data-add="${p.id}">${textoBotao(p.id)}</button>`;
}
// Atualiza os botões sem recriar a página (não interrompe vídeo nem perde o foco)
function atualizarBotoes() {
  document.querySelectorAll("button.add").forEach(b => {
    b.classList.toggle("dentro", b.dataset.add in carrinho);
    b.textContent = textoBotao(b.dataset.add);
  });
}

function verCarrinho() {
  const itens = Object.entries(carrinho).map(([id, qtd]) => ({ p: porId(id), qtd }));
  const total = itens.reduce((soma, { p, qtd }) => soma + valorItem(p, qtd), 0);
  if (!itens.length) {
    $("#conteudo").innerHTML = `<a class="voltar" href="#">← Voltar aos anúncios</a>
      <div class="caixa"><h1 tabindex="-1">Seu carrinho está vazio</h1><p>Adicione as peças de que gostou e envie tudo em uma única mensagem.</p></div>`;
    return;
  }
  const mensagem = [
    "Olá! Gostei destes itens do site:", "",
    ...itens.map(({ p, qtd }) => `• ${nomeItem(p, qtd)}: ${reais(valorItem(p, qtd))}`),
    "", `Total: ${reais(total)}`, "", "Ainda estão disponíveis?",
  ].join("\n");
  const enviar = WHATSAPP
    ? `<a class="botao" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>`
    : '<span class="botao desligado">Contato ainda não configurado</span>';

  $("#conteudo").innerHTML = `
    <a class="voltar" href="#">← Continuar vendo anúncios</a>
    <div class="caixa">
      <h1 tabindex="-1">Seu carrinho</h1>
      <ul class="itens">${itens.map(({ p, qtd }) => `
        <li>
          <a href="#${p.id}"><img src="midia/${p.id}-${p.capa}.jpg" alt=""></a>
          <div>
            <a href="#${p.id}">${p.titulo}</a>
            ${p.quantidade ? `<label>Quantidade:
              <select data-qtd="${p.id}">${Array.from({ length: p.quantidade }, (_, i) =>
                `<option ${i + 1 === qtd ? "selected" : ""}>${i + 1}</option>`).join("")}
              </select></label>` : ""}
            <button class="remover" data-add="${p.id}">Remover</button>
          </div>
          <strong>${reais(valorItem(p, qtd))}</strong>
        </li>`).join("")}
      </ul>
      <p class="total"><span>Total</span><strong>${reais(total)}</strong></p>
      <p>💵 Pagamento: <b>${PAGAMENTO}</b></p>
      ${enviar}
      <small>O envio da lista não reserva as peças. A disponibilidade é confirmada na conversa.</small>
    </div>`;
  document.querySelectorAll("[data-qtd]").forEach(s => s.onchange = () => {
    const id = s.dataset.qtd;
    carrinho[id] = +s.value; salvarCarrinho(); verCarrinho();
    $(`[data-qtd="${id}"]`).focus();
  });
}

function alternarItem(id) {
  if (id in carrinho) delete carrinho[id];
  else carrinho[id] = porId(id).quantidade || 1; // todas as unidades
  salvarCarrinho();
  if (location.hash !== "#carrinho") return atualizarBotoes();
  verCarrinho();
  ($(".remover") || $(".caixa h1")).focus();
}

// ----- Carrosséis (lista, anúncio e modal usam a mesma lógica) -----
// A foto de capa vem primeiro, seguida das demais e do vídeo
function midiasDe(p) {
  const ordem = [p.capa, ...Array.from({ length: p.fotos }, (_, i) => i + 1).filter(n => n !== p.capa)];
  const midias = ordem.map(n => ({ tipo: "foto", src: `midia/${p.id}-${n}.jpg` }));
  if (p.dim) midias.push({ tipo: "foto", src: `midia/${p.id}-medidas.jpg`, medidas: true }); // desenho das medidas, depois das fotos
  if (p.video) midias.push({ tipo: "video", src: `midia/${p.id}-video.mp4`, capa: `midia/${p.id}-video-capa.jpg` });
  return midias;
}

const slidesDe = (p, sobDemanda) => midiasDe(p).map((m, i) => `
  <div class="slide">${m.tipo === "video"
    ? `<video src="${m.src}" poster="${m.capa}" controls muted loop playsinline preload="none"></video>`
    : `<button class="ampliar" data-ampliar="${p.id}" data-i="${i}" aria-label="Ampliar foto ${i + 1}"><img src="${m.src}" alt="${p.titulo} - ${m.medidas ? "esquema de medidas" : "foto " + (i + 1)}" ${sobDemanda ? 'loading="lazy"' : ""}></button>`}
  </div>`).join("");

const slideAtual = trilho => Math.round(trilho.scrollLeft / trilho.clientWidth);

// Guarda o destino, para que toques rápidos nas setas não se percam
function irPara(trilho, i) {
  const total = trilho.children.length;
  const n = (i + total) % total;
  trilho.dataset.alvo = n;
  trilho.scrollTo({ left: n * trilho.clientWidth, behavior: "smooth" });
}
const passar = (trilho, passo) =>
  irPara(trilho, (trilho.dataset.alvo === undefined ? slideAtual(trilho) : +trilho.dataset.alvo) + passo);

// Chama aoMudar(i) quando o slide visível muda, e pausa o vídeo que saiu da tela
function acompanhar(trilho, aoMudar) {
  const i = slideAtual(trilho);
  if (+trilho.dataset.alvo === i) delete trilho.dataset.alvo;
  trilho.querySelectorAll("video").forEach(v => { if (v.parentElement !== trilho.children[i]) v.pause(); });
  aoMudar(i);
}
// Se a pessoa arrastar com o dedo ou o mouse, o destino antigo deixa de valer
document.addEventListener("pointerdown", e => {
  const trilho = e.target.closest?.(".slide")?.parentElement;
  if (trilho) delete trilho.dataset.alvo;
}, true);

// Só um vídeo toca por vez
document.addEventListener("play", e => {
  document.querySelectorAll("video").forEach(v => { if (v !== e.target) v.pause(); });
}, true);

// Vídeo que fica visível (pelo menos 60%) toca sozinho e sem som; ao sair de vista, pausa.
// Navegadores só permitem começar sem toque se o vídeo estiver mudo; o som liga nos controles.
const reduzMovimento = matchMedia("(prefers-reduced-motion: reduce)").matches;
const observadorVideo = new IntersectionObserver(entradas => entradas.forEach(({ target: v, isIntersecting }) => {
  if (!isIntersecting) v.pause();
  else if (!reduzMovimento) v.play().catch(() => {});
}), { threshold: 0.6 });
const observarVideos = raiz => raiz.querySelectorAll("video").forEach(v => observadorVideo.observe(v));

// ----- Modal de fotos -----
const modal = $("#modal");
const trilhoModal = $("#modal-trilho");

function abrirModal(id, inicio) {
  const p = porId(id);
  document.querySelectorAll("video").forEach(v => v.pause());
  trilhoModal.innerHTML = slidesDe(p);
  trilhoModal.querySelectorAll(".ampliar").forEach(b => b.replaceWith(b.firstElementChild)); // no modal a foto não é botão
  $("#modal-titulo").textContent = p.titulo;
  $("#modal-link").href = `#${p.id}`;
  $("#modal-link").hidden = location.hash === `#${p.id}`;
  delete trilhoModal.dataset.alvo;
  modal.showModal();
  trilhoModal.scrollLeft = inicio * trilhoModal.clientWidth;
  $("#modal-contador").textContent = `${inicio + 1} / ${trilhoModal.children.length}`;
  observarVideos(modal);
}

trilhoModal.onscroll = () => acompanhar(trilhoModal, i =>
  $("#modal-contador").textContent = `${i + 1} / ${trilhoModal.children.length}`);
modal.addEventListener("close", () => { trilhoModal.innerHTML = ""; }); // para o vídeo
modal.addEventListener("click", e => {
  const seta = e.target.closest("[data-passo]");
  if (seta) return passar(trilhoModal, +seta.dataset.passo);
  // Fecha no X, no link do anúncio ou ao tocar fora da foto
  if (e.target.closest(".fechar, #modal-link") || e.target.matches(".slide, #modal")) modal.close();
});
modal.addEventListener("keydown", e => {
  if (e.target.matches("video")) return;
  if (e.key === "ArrowLeft") passar(trilhoModal, -1);
  if (e.key === "ArrowRight") passar(trilhoModal, 1);
});

// ----- Compartilhar e copiar o link do anúncio -----
const urlDe = id => `${location.href.split("#")[0]}#${id}`;
const ICONES = {
  compartilhar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>',
  copiar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
};
// Só mostra "compartilhar" onde o aparelho tem o menu de compartilhamento (celulares e alguns computadores)
function botoesLink(p, comTexto) {
  const botao = (acao, texto) => `<button class="${comTexto ? "" : "icone"}" data-${acao}="${p.id}" aria-label="${texto}" title="${texto}">${ICONES[acao]}${comTexto ? texto : ""}</button>`;
  return (navigator.share ? botao("compartilhar", "Compartilhar") : "") + botao("copiar", "Copiar link");
}
let temporizadorAviso;
function aviso(texto) {
  const el = $("#aviso");
  el.textContent = texto;
  el.classList.add("visivel");
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(() => el.classList.remove("visivel"), 2200);
}
async function copiarLink(id) {
  const url = urlDe(id);
  try { await navigator.clipboard.writeText(url); }
  catch { // páginas sem acesso à área de transferência: usa o método antigo
    const campo = document.createElement("textarea");
    campo.value = url; campo.style.cssText = "position:fixed;opacity:0";
    document.body.append(campo); campo.select();
    const ok = document.execCommand("copy");
    campo.remove();
    if (!ok) return aviso("Não deu para copiar. Copie o endereço na barra do navegador.");
  }
  aviso("Link copiado!");
}
async function compartilhar(id) {
  const p = porId(id);
  try { await navigator.share({ title: p.titulo, text: `${p.titulo} por ${reais(precoDe(p))}`, url: urlDe(id) }); }
  catch (e) { if (e.name !== "AbortError") copiarLink(id); } // fechar o menu não é erro
}

// ----- Telas -----
function carrosselCard(p) {
  const total = midiasDe(p).length;
  return `
    <div class="foto">
      <div class="mini-trilho">${slidesDe(p, true)}</div>
      <button class="seta anterior" data-passo="-1" aria-label="Foto anterior">‹</button>
      <button class="seta proxima" data-passo="1" aria-label="Próxima foto">›</button>
      <span class="posicao">1 / ${total}</span>
      <div class="atalhos">${botoesLink(p)}</div>
      ${p.video ? '<span class="tem-video">▶ vídeo</span>' : ""}
      ${p.vendido ? '<b class="selo">Vendido</b>' : ""}
    </div>`;
}

function lista() {
  const termo = semAcento($("#busca").value.trim());
  const itens = PRODUTOS
    .filter(p => filtro.categoria === "Todos" || p.categoria === filtro.categoria)
    .filter(p => !filtro.video || p.video)
    .filter(p => semAcento(`${p.titulo} ${p.descricao} ${p.categoria}`).includes(termo))
    .sort((a, b) => !!a.vendido - !!b.vendido || (filtro.ordem === "menor" ? precoDe(a) - precoDe(b) : precoDe(b) - precoDe(a)));

  const cards = itens.map(p => `
    <div class="card ${p.vendido ? "vendido" : ""}">
      ${carrosselCard(p)}
      <a href="#${p.id}">
      <div class="info">
        <h2>${tituloDe(p)}</h2>
        ${precoDePor(p, "valores")}
        <small>${LOCAL}</small>
      </div>
      </a>
      ${botaoCarrinho(p)}
    </div>`).join("");

  $("#conteudo").innerHTML = `
    <div class="barra">
      <p><strong>${itens.length}</strong> ${itens.length === 1 ? "anúncio" : "anúncios"} em ${LOCAL}</p>
      <button class="chip ${filtro.video ? "ativa" : ""}" id="so-video" aria-pressed="${filtro.video}">▶ Só com vídeo</button>
      <label>Ordenar:
        <select id="ordem">
          <option value="maior">Maior preço</option>
          <option value="menor">Menor preço</option>
        </select>
      </label>
    </div>
    <div class="grade">${cards || "<p>Nenhum anúncio encontrado.</p>"}</div>`;
  $("#ordem").value = filtro.ordem;
  $("#ordem").onchange = e => { filtro.ordem = e.target.value; lista(); $("#ordem").focus(); };
  $("#so-video").onclick = () => { filtro.video = !filtro.video; lista(); $("#so-video").focus(); };
  observarVideos($("#conteudo"));
}

function botaoContato(p) {
  if (p.vendido) return '<span class="botao desligado">Vendido</span>';
  if (!WHATSAPP) return '<span class="botao desligado">Contato ainda não configurado</span>';
  const msg = encodeURIComponent(`Olá! Tenho interesse no anúncio "${tituloDe(p)}" (${reais(precoDe(p))}). Ainda está disponível?`);
  return `<a class="botao" href="https://wa.me/${WHATSAPP}?text=${msg}" target="_blank" rel="noopener">Chamar no WhatsApp</a>`;
}

// ----- Esquema de medidas (desenho ilustrativo; as proporções seguem as medidas da peça) -----
// "1,40 m" -> 140, "85 cm" -> 85
const emCm = v => { const n = parseFloat(String(v).replace(",", ".")); return /cm/i.test(v) ? n : n * 100; };
function esquemaSvg(d) {
  const linha = (x1, y1, x2, y2, c = "") => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${c}"/>`;
  // Cota: linha com um traço de cada lado
  const cotaH = (x1, x2, y) => linha(x1, y, x2, y, "cota") + linha(x1, y - 6, x1, y + 6, "cota") + linha(x2, y - 6, x2, y + 6, "cota");
  const cotaV = (x, y1, y2) => linha(x, y1, x, y2, "cota") + linha(x - 6, y1, x + 6, y1, "cota") + linha(x - 6, y2, x + 6, y2, "cota");
  const rotuloH = (x, y, nome, valor) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle"><tspan class="nome">${nome}:</tspan> <tspan class="valor">${valor}</tspan></text>`;
  // Nomes longos quebram em duas linhas, para caber no desenho
  const linhasDe = nome => { const i = nome.length > 12 ? nome.lastIndexOf(" ") : -1; return i > 0 ? [nome.slice(0, i), nome.slice(i + 1)] : [nome]; };
  const rotuloV = (x, y, nome, valor) => {
    const nomes = linhasDe(nome).map((l, n) => `<tspan class="nome" x="${x.toFixed(1)}" dy="${n ? 18 : 0}">${l}</tspan>`).join("");
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${nomes}<tspan class="valor" x="${x.toFixed(1)}" dy="18">${valor}</tspan></text>`;
  };
  let corpo, descricao;

  if (d.tipo === "circulo") {
    corpo = `<circle cx="135" cy="125" r="100" class="peca"/><circle cx="135" cy="125" r="88" class="fino"/>` +
      cotaH(35, 235, 125) + rotuloH(135, 268, "Diâmetro", d.d);
    descricao = `diâmetro ${d.d}`;
  } else if (d.tipo === "pendente") {
    const D = emCm(d.d), A = emCm(d.a);
    const s = Math.min(230 / D, 190 / A), w = D * s, ry = Math.max(8, w * 0.15);
    const cx = 135, topo = 20, base = topo + A * s, cy = base - ry, capa = Math.max(26, w * 0.2);
    corpo = `<rect x="${cx - capa / 2}" y="${topo}" width="${capa}" height="12" rx="3" class="peca"/>` +
      linha(cx - capa / 3, topo + 12, cx - w / 2 + 6, cy) + linha(cx, topo + 12, cx, cy) + linha(cx + capa / 3, topo + 12, cx + w / 2 - 6, cy) +
      `<ellipse cx="${cx}" cy="${cy.toFixed(1)}" rx="${(w / 2).toFixed(1)}" ry="${ry.toFixed(1)}" class="peca"/><ellipse cx="${cx}" cy="${cy.toFixed(1)}" rx="${(w / 2 * 0.8).toFixed(1)}" ry="${(ry * 0.65).toFixed(1)}" class="fino"/>` +
      cotaV(cx + w / 2 + 28, topo, base) + rotuloV(cx + w / 2 + 38, topo + (A * s) / 2 - 27, "Altura total", d.a) +
      cotaH(cx - w / 2, cx + w / 2, base + 26) + rotuloH(cx, base + 52, "Diâmetro", d.d);
    descricao = `diâmetro ${d.d}, altura total ${d.a}`;
  } else if (d.tipo === "placa") {
    const L = emCm(d.l), A = emCm(d.a);
    const s = Math.min(200 / A, 200 / L), w = L * s, h = A * s, x = 135 - w / 2, y = 20;
    corpo = `<rect x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="4" class="peca"/>` +
      cotaV(x + w + 28, y, y + h) + rotuloV(x + w + 38, y + h / 2 - 27, "Altura", d.a) +
      cotaH(x, x + w, y + h + 24) + rotuloH(135, y + h + 50, "Largura", d.l);
    descricao = `altura ${d.a}, largura ${d.l}`;
  } else {
    // Caixa em perspectiva: frente, topo e lado, com as arestas escondidas tracejadas.
    // Largura, altura e profundidade usam a mesma escala (a profundidade é encurtada pela perspectiva).
    const W = emCm(d.l), H = emCm(d.a), P = emCm(d.p);
    const kx = 0.4, ky = 0.3;
    const s = Math.min(240 / (W + kx * P), 150 / (H + ky * P));
    const fw = W * s, fh = H * s, dx = kx * P * s, dy = ky * P * s;
    const fx = 24 + (240 - fw - dx) / 2, y0 = 24 + (150 - fh - dy) / 2, fy = y0 + dy; // y0: topo do fundo; fy: topo da frente
    const dir = fx + fw + dx; // borda direita do desenho
    const pts = a => a.map(p => p.map(n => n.toFixed(1)).join(",")).join(" ");
    const nomeA = d.rotuloA || "Altura";
    const yAlt = y0 + Math.max(4, fh / 2 - 27);
    const fimAlt = yAlt + 18 * (linhasDe(nomeA).length + 1);
    const yProf = Math.max(fy + fh + 16, fimAlt + 26);
    corpo = `<polygon points="${pts([[fx, fy], [fx + dx, y0], [fx + dx + fw, y0], [fx + fw, fy]])}" class="topo"/>
      <polygon points="${pts([[fx + fw, fy], [dir, y0], [dir, y0 + fh], [fx + fw, fy + fh]])}" class="lado"/>
      <rect x="${fx.toFixed(1)}" y="${fy.toFixed(1)}" width="${fw.toFixed(1)}" height="${fh.toFixed(1)}" class="peca"/>
      ${linha(fx, fy + fh, fx + dx, y0 + fh, "escondida")}${linha(fx + dx, y0 + fh, dir, y0 + fh, "escondida")}${linha(fx + dx, y0 + fh, fx + dx, y0, "escondida")}
      ${cotaH(fx, fx + fw, fy + fh + 26)}${rotuloH(fx + fw / 2, fy + fh + 52, d.rotuloL || "Largura", d.l)}
      ${cotaV(dir + 22, y0, y0 + fh)}${rotuloV(dir + 32, yAlt, nomeA, d.a)}
      ${linha(fx + fw + 8, fy + fh + 10, dir + 8, y0 + fh + 10, "cota")}<text x="${(dir + 14).toFixed(1)}" y="${yProf.toFixed(1)}"><tspan class="nome">Profundidade</tspan><tspan class="valor" x="${(dir + 14).toFixed(1)}" dy="18">${d.p}</tspan></text>`;
    descricao = `${(d.rotuloL || "largura").toLowerCase()} ${d.l}, ${nomeA.toLowerCase()} ${d.a}, profundidade ${d.p}`;
  }
  return `<figure class="esquema">${d.nome ? `<figcaption>${d.nome}</figcaption>` : ""}
    <svg viewBox="0 0 430 290" role="img" aria-label="Esquema de medidas${d.nome ? " - " + d.nome : ""}: ${descricao}">${corpo}</svg></figure>`;
}
const esquemas = p => [].concat(p.dim || []).map(esquemaSvg).join("");

function detalhe(p) {
  const midias = midiasDe(p);
  const extra = p.conjunto && p.quantidade === p.conjunto
    ? `Unidade: ${reais(p.unidade)} · Conjunto com ${p.conjunto}: ${reais(p.preco)}`
    : p.conjunto ? `Unidade: ${reais(p.unidade)}` : p.extra;

  $("#conteudo").innerHTML = `
    <a class="voltar" href="#">← Voltar aos anúncios</a>
    <article>
      <section class="galeria">
        <div class="carrossel">
          <div id="trilho">${slidesDe(p)}</div>
          <button class="seta anterior" aria-label="Anterior">‹</button>
          <button class="seta proxima" aria-label="Próximo">›</button>
          <span id="contador"></span>
        </div>
        <div class="miniaturas">${midias.map((m, i) => `
          <button data-mini="${i}" aria-label="${m.tipo} ${i + 1}">
            <img src="${m.capa || m.src}" alt="">${m.tipo === "video" ? "<span>▶</span>" : ""}
          </button>`).join("")}
        </div>
      </section>
      <aside>
        <h1>${tituloDe(p)}</h1>
        ${precoDePor(p, "preco")}
        ${extra ? `<p class="extra">${extra}</p>` : ""}
        ${botaoCarrinho(p)}
        ${botaoContato(p)}
        <div class="links">${botoesLink(p, true)}</div>
        <p class="local">💵 Pagamento: ${PAGAMENTO}</p>
        <p class="local">📍 Retirada no bairro ${LOCAL}</p>
      </aside>
      <section class="texto">
        <h3>Descrição</h3><p>${p.descricao}</p>
        <h3>Medidas</h3>
        <div class="medidas"><ul>${p.medidas.map(m => `<li>${m}</li>`).join("")}</ul>
          <div class="esquemas">${esquemas(p)}<small>Desenho proporcional às medidas (a profundidade aparece encurtada).</small></div></div>
        <h3>Área da casa</h3><p>${p.categoria}</p>
      </section>
    </article>`;

  const trilho = $("#trilho");
  const miniaturas = [...document.querySelectorAll(".miniaturas button")];
  const marcar = i => {
    $("#contador").textContent = `${i + 1} / ${midias.length}`;
    miniaturas.forEach((b, n) => b.classList.toggle("ativa", n === i));
  };
  // Vale para setas, miniaturas, teclado e deslize com o dedo
  trilho.onscroll = () => acompanhar(trilho, marcar);
  $(".carrossel .anterior").onclick = () => passar(trilho, -1);
  $(".carrossel .proxima").onclick = () => passar(trilho, 1);
  miniaturas.forEach((b, n) => b.onclick = () => irPara(trilho, n));
  document.onkeydown = e => {
    if (modal.open || e.target.matches("input, select, video")) return;
    if (e.key === "ArrowLeft") passar(trilho, -1);
    if (e.key === "ArrowRight") passar(trilho, 1);
  };
  marcar(0);
  observarVideos($("#conteudo"));
}

function rota() {
  if (naLista) rolagem = scrollY; // saindo da lista (ou redesenhando): guarda a posição
  if (modal.open) modal.close();
  document.onkeydown = null;
  naLista = false;
  if (location.hash === "#carrinho") {
    document.title = "Seu carrinho";
    verCarrinho(); scrollTo(0, 0);
    return;
  }
  const p = porId(location.hash.slice(1));
  document.title = p ? `${p.titulo} - ${reais(precoDe(p))}` : "Desapego de Mudança - Móveis no Castelo, BH";
  if (p) { detalhe(p); scrollTo(0, 0); }
  else { naLista = true; lista(); scrollTo(0, rolagem); }
}

// Busca ou categoria nova: mostra os resultados desde o começo
function irParaLista() {
  rolagem = 0;
  if (location.hash.length > 1) { naLista = false; location.hash = ""; }
  else { lista(); scrollTo(0, 0); }
}

function menu() {
  // Só mostra áreas que têm algum anúncio
  const nomes = ["Todos", ...AREAS.filter(area => PRODUTOS.some(p => p.categoria === area))];
  $("#categorias").innerHTML = nomes.map(n =>
    `<button class="${n === filtro.categoria ? "ativa" : ""}">${n}</button>`).join("");
  document.querySelectorAll("#categorias button").forEach(b => b.onclick = () => {
    filtro.categoria = b.textContent;
    document.querySelectorAll("#categorias button").forEach(x => x.classList.toggle("ativa", x === b));
    irParaLista();
  });
}

$("#busca").oninput = irParaLista;
$("#conteudo").addEventListener("click", e => {
  const botao = e.target.closest("[data-add]");
  if (botao) return alternarItem(botao.dataset.add);
  const copiar = e.target.closest("[data-copiar]");
  if (copiar) return copiarLink(copiar.dataset.copiar);
  const compartilhando = e.target.closest("[data-compartilhar]");
  if (compartilhando) return compartilhar(compartilhando.dataset.compartilhar);
  const foto = e.target.closest("[data-ampliar]");
  if (foto) return abrirModal(foto.dataset.ampliar, +foto.dataset.i);
  const seta = e.target.closest("[data-passo]");
  if (seta) passar(seta.parentElement.querySelector(".mini-trilho"), +seta.dataset.passo);
});
// Contador dos cards. "scroll" não sobe pela árvore, por isso o true (captura)
$("#conteudo").addEventListener("scroll", e => {
  const trilho = e.target;
  if (!trilho.classList?.contains("mini-trilho")) return;
  acompanhar(trilho, i => {
    trilho.parentElement.querySelector(".posicao").textContent = `${i + 1} / ${trilho.children.length}`;
    trilho.parentElement.classList.toggle("passou", i > 0);
  });
}, true);
// Carrinho alterado em outra aba: atualiza sem tirar a pessoa de onde está
addEventListener("storage", e => {
  if (e.key !== "carrinho" && e.key !== null) return;
  carregarCarrinho(); atualizarContador(); atualizarBotoes();
  if (location.hash === "#carrinho") verCarrinho();
});
carregarCarrinho();
salvarCarrinho();
addEventListener("hashchange", rota);
menu();
rota();
