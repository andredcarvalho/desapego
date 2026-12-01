// ===== CONFIGURAÇÃO =====
// WhatsApp com DDI + DDD, somente números. Ex.: "5531999998888"
const WHATSAPP = "5531991916791";
const LOCAL = "Castelo, Belo Horizonte - MG";
const PAGAMENTO = "Pix ou dinheiro";
const ACRESCIMO_DE = 0.10; // preço "de" = preço atual + 10%

// ===== ANÚNCIOS =====
// Para marcar como vendido, acrescente  vendido: true  no anúncio.
// "fotos": quantidade de fotos em midia/ (a nº 1 costuma ser o anúncio com texto).
// "capa": número da foto usada na listagem.
const PRODUTOS = [
  { id: "fliperama", titulo: "Fliperama Atari", preco: 2000, categoria: "Lazer",
    descricao: "Clássico e estiloso, ideal para sala de jogos, área de lazer ou brinquedoteca.",
    medidas: ["Largura: 85 cm", "Profundidade: 60 cm", "Altura: 157 cm"],
    fotos: 2, capa: 2, video: true },
  { id: "armario-multiuso", titulo: "Armário multiuso com 2 portas de correr", preco: 1300, categoria: "Armários",
    descricao: "Armário feito sob medida em marcenaria, branco com portas em tons de rosa e lilás, e prateleiras internas. Para brinquedos, livros, roupas, sapatos ou material de escritório.",
    medidas: ["Largura: 1,40 m", "Altura: 1,20 m", "Profundidade: 37 cm"],
    fotos: 2, capa: 2, video: true },
  { id: "banquetas", titulo: "Banquetas altas estofadas caramelo", preco: 1300, categoria: "Sala e cozinha",
    unidade: 250, conjunto: 6, // preco vale para o conjunto de 6
    quantidade: 6, // quantas ainda restam: diminua conforme vender
    descricao: "Design moderno, assento e encosto estofados, pés de madeira e apoio metálico para os pés. Ideais para bancadas, cozinhas americanas e áreas gourmet. Vendidas juntas ou separadamente.",
    medidas: ["Largura: 33 cm", "Profundidade: 35 cm", "Altura: 95 cm"],
    fotos: 2, capa: 2, video: true },
  { id: "armarios-linho", titulo: "Conjunto de armários em linho", preco: 1200, categoria: "Armários",
    extra: "Preço do conjunto. Vendidos juntos ou separados (consulte o valor avulso).",
    descricao: "Marcenaria sob medida: um armário arquivo com nicho aberto e gavetas, e um armário lateral com portas.",
    medidas: ["Arquivo: 46 cm (L) × 163 cm (A) × 43 cm (P)", "Lateral: 90 cm (L) × 163 cm (A) × 44 cm (P)"],
    fotos: 2, capa: 2 },
  { id: "bancada", titulo: "Bancada suspensa (escrivaninha e penteadeira)", preco: 1100, categoria: "Quarto infantil",
    descricao: "Bancada de marcenaria com 5 gavetas sem puxadores aparentes e compartimento com tampo de vidro e divisórias para laços e bijuterias. Ampla superfície para estudos, computador e maquiagem.",
    medidas: ["Largura: 3,35 m", "Profundidade: 65 cm", "Altura da bancada: 16 cm"],
    fotos: 3, capa: 2 },
  { id: "aparador", titulo: "Aparador rústico em madeira maciça", preco: 1000, categoria: "Sala e cozinha",
    descricao: "Aparador grande em madeira maciça (não é MDF), design minimalista e acabamento natural. Estrutura robusta com pés inteiriços.",
    medidas: ["Comprimento: 2,20 m", "Altura: 80 cm", "Profundidade: 39 cm"],
    fotos: 2, capa: 2, video: true },
  { id: "estante-industrial", titulo: "Estante industrial decorativa", preco: 850, categoria: "Estantes",
    descricao: "Estrutura metálica preta e prateleiras em madeira, com nichos assimétricos. Para salas, quartos e escritórios. Objetos de decoração das fotos não inclusos.",
    medidas: ["Largura: 90 cm", "Altura: 180 cm", "Profundidade: 30 cm"],
    fotos: 3, capa: 2 },
  { id: "armario-aereo", titulo: "Armário aéreo de marcenaria rosa e lilás", preco: 800, categoria: "Armários",
    descricao: "2 nichos decorativos abertos e 2 portas basculantes com pistão a gás. Faz parte de um conjunto de marcenaria.",
    medidas: ["Largura: 2,41 m", "Altura: 40 cm", "Profundidade: 32 cm"],
    fotos: 2, capa: 1 },
  { id: "lustre", titulo: "Lustre pendente de cristal LED, 2 anéis", preco: 600, categoria: "Decoração",
    descricao: "Cristais facetados, LED integrado, acabamento cromado espelhado e cabos de aço com altura regulável.",
    medidas: ["Diâmetro: 60 cm", "Altura total (do teto ao lustre): 74 cm"],
    fotos: 4, capa: 2, video: true },
  { id: "estante-linho", titulo: "Estante multiuso de marcenaria, acabamento linho", preco: 600, categoria: "Estantes",
    descricao: "Prateleiras amplas e resistentes, para escritório, consultório, biblioteca ou residência. Faz parte de um conjunto de armários.",
    medidas: ["Largura: 72 cm", "Altura: 163 cm", "Profundidade: 60 cm"],
    fotos: 2, capa: 2 },
  { id: "escultura", titulo: "Escultura de parede em metal dourado", preco: 550, categoria: "Decoração",
    descricao: "Escultura em espiral com acabamento dourado acetinado. Para halls, corredores, salas e consultórios.",
    medidas: ["Altura: 1,32 m", "Largura: 26 cm"],
    fotos: 3, capa: 1 },
  { id: "armario-baixo", titulo: "Armário baixo de marcenaria, 3 portas", preco: 500, categoria: "Armários",
    descricao: "Móvel sob medida em rosa e lilás, com divisão interna em dois níveis. Para brinquedos, livros, roupas e material escolar.",
    medidas: ["Largura: 140 cm", "Profundidade: 42 cm", "Altura: 56 cm"],
    fotos: 2, capa: 2 },
  { id: "poltrona", titulo: "Poltrona decorativa concha bege", preco: 350, categoria: "Sala e cozinha",
    descricao: "Tecido aveludado bege claro, encosto em formato de pétalas e pés de madeira. Usada, apresenta leves manchas no tecido.",
    medidas: ["Largura: 81 cm", "Profundidade: 70 cm", "Altura: 84 cm"],
    fotos: 2, capa: 2, video: true },
  { id: "espelho", titulo: "Espelho redondo Adnet rosa", preco: 180, categoria: "Decoração",
    descricao: "Delicado e versátil, para quartos, closets, penteadeiras e lavabos. Em ótimo estado de conservação.",
    medidas: ["Diâmetro: 61 cm"],
    fotos: 2, capa: 2 },
  { id: "montessori", titulo: "Estante infantil Montessori para livros", preco: 120, categoria: "Quarto infantil",
    descricao: "Deixa os livros visíveis e ao alcance da criança. Estrutura resistente. Livros das fotos não inclusos.",
    medidas: ["Largura: 78 cm", "Profundidade: 27 cm", "Altura: 96 cm"],
    fotos: 3, capa: 2 },
];
