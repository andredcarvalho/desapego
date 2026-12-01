const $ = s => document.querySelector(s);
const reais = v => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const semAcento = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const filtro = { categoria: "Todos", ordem: "maior" };
let rolagem = 0;

// ----- Carrinho: guarda { id: quantidade } no navegador do comprador -----
let carrinho = {};
function carregarCarrinho() {
  try { carrinho = JSON.parse(localStorage.getItem("carrinho")) || {}; } catch { carrinho = {}; }
  // Descarta anúncios que saíram do ar ou já foram vendidos
  for (const id in carrinho) {
    const p = PRODUTOS.find(x => x.id === id);
    if (!p || p.vendido) delete carrinho[id];
    else carrinho[id] = Math.min(Math.max(1, carrinho[id] | 0), p.quantidade || 1);
  }
}
function salvarCarrinho() {
  try { localStorage.setItem("carrinho", JSON.stringify(carrinho)); } catch {}
  $("#total-itens").textContent = Object.keys(carrinho).length;
}
// Quem leva todas as unidades paga o preço do conjunto
const valorItem = (p, qtd) => p.quantidade && qtd < p.quantidade ? p.unidade * qtd : p.preco;
const nomeItem = (p, qtd) => p.quantidade ? `${p.titulo.replace(/ \(.*\)$/, "")} - ${qtd} un.` : p.titulo;

function botaoCarrinho(p) {
  if (p.vendido) return "";
  const dentro = p.id in carrinho;
  return `<button class="add ${dentro ? "dentro" : ""}" data-add="${p.id}">${dentro ? "✓ No carrinho (remover)" : "+ Adicionar ao carrinho"}</button>`;
}

function verCarrinho() {
  const itens = Object.entries(carrinho).map(([id, qtd]) => ({ p: PRODUTOS.find(x => x.id === id), qtd }));
  const total = itens.reduce((soma, { p, qtd }) => soma + valorItem(p, qtd), 0);
  if (!itens.length) {
    $("#conteudo").innerHTML = `<a class="voltar" href="#">← Voltar aos anúncios</a>
      <div class="caixa"><h1>Seu carrinho está vazio</h1><p>Adicione as peças de que gostou e envie tudo em uma única mensagem.</p></div>`;
    return;
  }
  const mensagem = [
    "Olá! Gostei destes itens do site:", "",
    ...itens.map(({ p, qtd }) => `• ${nomeItem(p, qtd)}: ${reais(valorItem(p, qtd))}`),
    "", `Total: ${reais(total)}`, "", "Ainda estão disponíveis?",
  ].join("\n");

  $("#conteudo").innerHTML = `
    <a class="voltar" href="#">← Continuar vendo anúncios</a>
    <div class="caixa">
      <h1>Seu carrinho</h1>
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
      <a class="botao" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>
      <small>O envio da lista não reserva as peças. A disponibilidade é confirmada na conversa.</small>
    </div>`;
  document.querySelectorAll("[data-qtd]").forEach(s => s.onchange = () => {
    carrinho[s.dataset.qtd] = +s.value; salvarCarrinho(); verCarrinho();
  });
}

// Adiciona ou remove sem recarregar a página (não interrompe carrossel nem vídeo)
function alternarItem(id) {
  if (id in carrinho) delete carrinho[id];
  else carrinho[id] = PRODUTOS.find(x => x.id === id).quantidade || 1; // conjunto completo
  salvarCarrinho();
  if (location.hash === "#carrinho") return verCarrinho();
  document.querySelectorAll(`[data-add="${id}"]`).forEach(b => b.outerHTML = botaoCarrinho(PRODUTOS.find(x => x.id === id)));
}

// A foto de capa vem primeiro, seguida das demais e do vídeo
function midiasDe(p) {
  const ordem = [p.capa, ...Array.from({ length: p.fotos }, (_, i) => i + 1).filter(n => n !== p.capa)];
  const midias = ordem.map(n => ({ tipo: "foto", src: `midia/${p.id}-${n}.jpg` }));
  if (p.video) midias.push({ tipo: "video", src: `midia/${p.id}-video.mp4`, capa: `midia/${p.id}-video-capa.jpg` });
  return midias;
}

function carrosselCard(p) {
  const midias = midiasDe(p);
  return `
    <div class="foto">
      <div class="mini-trilho">${midias.map((m, i) => `
        <div class="slide">${m.tipo === "video"
          ? `<video src="${m.src}" poster="${m.capa}" controls playsinline preload="none"></video>`
          : `<a href="#${p.id}"><img src="${m.src}" alt="${p.titulo} - foto ${i + 1}" loading="lazy"></a>`}
        </div>`).join("")}
      </div>
      <button class="seta anterior" data-passo="-1" aria-label="Foto anterior">‹</button>
      <button class="seta proxima" data-passo="1" aria-label="Próxima foto">›</button>
      <span class="posicao">1 / ${midias.length}</span>
      ${p.video ? '<span class="tem-video">▶ vídeo</span>' : ""}
      ${p.vendido ? '<b class="selo">Vendido</b>' : ""}
    </div>`;
}

const slideAtual = trilho => Math.round(trilho.scrollLeft / trilho.clientWidth);

function passarCard(botao) {
  const trilho = botao.parentElement.querySelector(".mini-trilho");
  const total = trilho.children.length;
  const n = (slideAtual(trilho) + Number(botao.dataset.passo) + total) % total;
  trilho.scrollTo({ left: n * trilho.clientWidth, behavior: "smooth" });
}

function lista() {
  const termo = semAcento($("#busca").value.trim());
  const itens = PRODUTOS
    .filter(p => filtro.categoria === "Todos" || p.categoria === filtro.categoria)
    .filter(p => semAcento(`${p.titulo} ${p.descricao} ${p.categoria}`).includes(termo))
    .sort((a, b) => !!a.vendido - !!b.vendido || (filtro.ordem === "menor" ? a.preco - b.preco : b.preco - a.preco));

  const cards = itens.map(p => `
    <div class="card ${p.vendido ? "vendido" : ""}">
      ${carrosselCard(p)}
      <a href="#${p.id}">
      <div class="info">
        <h2>${p.titulo}</h2>
        <strong>${reais(p.preco)}</strong>
        <small>${LOCAL}</small>
      </div>
      </a>
      ${botaoCarrinho(p)}
    </div>`).join("");

  $("#conteudo").innerHTML = `
    <div class="barra">
      <p><strong>${itens.length}</strong> ${itens.length === 1 ? "anúncio" : "anúncios"} em ${LOCAL}</p>
      <label>Ordenar:
        <select id="ordem">
          <option value="maior">Maior preço</option>
          <option value="menor">Menor preço</option>
        </select>
      </label>
    </div>
    <div class="grade">${cards || "<p>Nenhum anúncio encontrado.</p>"}</div>`;
  $("#ordem").value = filtro.ordem;
  $("#ordem").onchange = e => { filtro.ordem = e.target.value; lista(); };
}

function botaoContato(p) {
  if (p.vendido) return '<span class="botao desligado">Vendido</span>';
  if (!WHATSAPP) return '<span class="botao desligado">Contato ainda não configurado</span>';
  const msg = encodeURIComponent(`Olá! Tenho interesse no anúncio "${p.titulo}" (${reais(p.preco)}). Ainda está disponível?`);
  return `<a class="botao" href="https://wa.me/${WHATSAPP}?text=${msg}" target="_blank" rel="noopener">Chamar no WhatsApp</a>`;
}

function detalhe(p) {
  const midias = midiasDe(p);

  $("#conteudo").innerHTML = `
    <a class="voltar" href="#">← Voltar aos anúncios</a>
    <article>
      <section class="galeria">
        <div class="carrossel">
          <div id="trilho">${midias.map((m, i) => `
            <div class="slide">${m.tipo === "video"
              ? `<video src="${m.src}" poster="${m.capa}" controls playsinline preload="none"></video>`
              : `<a href="${m.src}" target="_blank"><img src="${m.src}" alt="${p.titulo} - foto ${i + 1}"></a>`}
            </div>`).join("")}
          </div>
          <button class="seta anterior" aria-label="Anterior">‹</button>
          <button class="seta proxima" aria-label="Próximo">›</button>
          <span id="contador"></span>
        </div>
        <div class="miniaturas">${midias.map((m, i) => `
          <button data-i="${i}" aria-label="${m.tipo} ${i + 1}">
            <img src="${m.capa || m.src}" alt="">${m.tipo === "video" ? "<span>▶</span>" : ""}
          </button>`).join("")}
        </div>
      </section>
      <aside>
        <h1>${p.titulo}</h1>
        <p class="preco">${reais(p.preco)}</p>
        ${p.extra ? `<p class="extra">${p.extra}</p>` : ""}
        ${botaoCarrinho(p)}
        ${botaoContato(p)}
        <p class="local">📍 Retirada no bairro ${LOCAL}</p>
      </aside>
      <section class="texto">
        <h3>Descrição</h3><p>${p.descricao}</p>
        <h3>Medidas</h3><ul>${p.medidas.map(m => `<li>${m}</li>`).join("")}</ul>
        <h3>Categoria</h3><p>${p.categoria}</p>
      </section>
    </article>`;

  const trilho = $("#trilho");
  const miniaturas = [...document.querySelectorAll(".miniaturas button")];
  let atual = 0;
  const marcar = i => {
    atual = i;
    $("#contador").textContent = `${i + 1} / ${midias.length}`;
    miniaturas.forEach((b, n) => b.classList.toggle("ativa", n === i));
    // Pausa o vídeo quando ele sai da tela
    trilho.querySelectorAll("video").forEach(v => { if (v.parentElement !== trilho.children[i]) v.pause(); });
  };
  const ir = i => {
    const n = (i + midias.length) % midias.length;
    trilho.scrollTo({ left: n * trilho.clientWidth, behavior: "smooth" });
  };
  // Vale para setas, miniaturas, teclado e deslize com o dedo
  trilho.onscroll = () => {
    const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
    if (i !== atual) marcar(i);
  };
  $(".anterior").onclick = () => ir(atual - 1);
  $(".proxima").onclick = () => ir(atual + 1);
  miniaturas.forEach((b, n) => b.onclick = () => ir(n));
  document.onkeydown = e => {
    if (e.target.matches("input, select, video")) return;
    if (e.key === "ArrowLeft") ir(atual - 1);
    if (e.key === "ArrowRight") ir(atual + 1);
  };
  marcar(0);
}

function rota() {
  document.onkeydown = null;
  if (location.hash === "#carrinho") {
    document.title = "Seu carrinho";
    verCarrinho(); scrollTo(0, 0);
    return;
  }
  const p = PRODUTOS.find(x => x.id === location.hash.slice(1));
  document.title = p ? `${p.titulo} - ${reais(p.preco)}` : "Desapego de Mudança - Móveis no Castelo, BH";
  if (p) { detalhe(p); scrollTo(0, 0); }
  else { lista(); scrollTo(0, rolagem); }
}

function irParaLista() {
  if (location.hash.length > 1) location.hash = ""; else lista();
}

function menu() {
  const nomes = ["Todos", ...new Set(PRODUTOS.map(p => p.categoria))];
  $("#categorias").innerHTML = nomes.map(n =>
    `<button class="${n === filtro.categoria ? "ativa" : ""}">${n}</button>`).join("");
  document.querySelectorAll("#categorias button").forEach(b => b.onclick = () => {
    filtro.categoria = b.textContent; rolagem = 0; menu(); irParaLista();
  });
}

$("#busca").oninput = irParaLista;
$("#conteudo").addEventListener("click", e => {
  const botao = e.target.closest("[data-add]");
  if (botao) return alternarItem(botao.dataset.add);
  const seta = e.target.closest("[data-passo]");
  if (seta) return passarCard(seta);
  if (e.target.closest(".card")) rolagem = scrollY;
});
// Atualiza o contador do card (setas ou deslize) e pausa o vídeo que saiu da tela
$("#conteudo").addEventListener("scroll", e => {
  const trilho = e.target;
  if (!trilho.classList?.contains("mini-trilho")) return;
  const i = slideAtual(trilho);
  trilho.parentElement.querySelector(".posicao").textContent = `${i + 1} / ${trilho.children.length}`;
  trilho.parentElement.classList.toggle("passou", i > 0);
  trilho.querySelectorAll("video").forEach(v => { if (v.parentElement !== trilho.children[i]) v.pause(); });
}, true);
// Mantém o carrinho igual quando o site está aberto em mais de uma aba
addEventListener("storage", () => { carregarCarrinho(); salvarCarrinho(); rota(); });
carregarCarrinho();
salvarCarrinho();
addEventListener("hashchange", rota);
menu();
rota();
