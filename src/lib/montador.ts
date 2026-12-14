// Monte seu PC: separa o estoque do site em pecas de computador e confere a
// compatibilidade entre elas. Sem "server-only": a tela do montador (navegador) e
// a pagina /pedido (servidor) usam as mesmas regras.
//
// Tudo sai do NOME do produto, porque a categoria do Shop 9 nem sempre ajuda (ex.: a
// GeForce RTX 5060 esta cadastrada em "Processadores"). Produto que nao se encaixa em
// nenhuma regra simplesmente nao aparece no montador.

import { formatarPreco, nomeBonito } from "./formatar";

export type Parte =
  | "cpu"
  | "placa"
  | "memoria"
  | "armazenamento"
  | "video"
  | "cooler"
  | "fonte"
  | "gabinete"
  | "monitor"
  | "teclado"
  | "mouse"
  | "audio"
  | "mousepad"
  | "fans"
  | "cadeira"
  | "mesa";

export type Ram = "DDR3" | "DDR4" | "DDR5";

export type Peca = {
  codigo: string;
  nome: string;
  preco: number;
  foto_url: string | null;
  parte: Parte;
  /** Processador: soquete. */
  socket?: string;
  /** Placa-mae: soquetes aceitos. */
  sockets?: string[];
  /** Memoria: tipo. Placa-mae: tipos aceitos. */
  ram?: Ram;
  rams?: Ram[];
  /** Processador: tem video integrado. */
  videoIntegrado?: boolean;
  /** Processador: vem com cooler na caixa (OEM/tray nao vem). */
  comCooler?: boolean;
  /** Fonte: potencia em watts. */
  watts?: number;
  /** Placa de video: fonte minima recomendada. */
  fonteMinima?: number;
  /** Armazenamento: SSD M.2 NVMe (precisa de encaixe M.2 na placa-mae). */
  nvme?: boolean;
  /** Placa-mae: tem encaixe M.2. */
  m2?: boolean;
  /** Gabinete ou peca com luz RGB. */
  rgb?: boolean;
  /** Gabinete que ja vem com fans. */
  fans?: boolean;
  /** Water cooler (desenho diferente no montador). */
  water?: boolean;
  /** Kit teclado + mouse. */
  kit?: boolean;
  /** Memoria: capacidade em GB. */
  gb?: number;
};

export function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
}

// ---- Soquetes ----

const CHIPSETS: [RegExp, string][] = [
  [/\b(h61|h67|b75|h77|z68|z77)(?:m[a-z]?)?\b/, "1155"],
  [/\b(h81|b85|h87|h97|z87|z97)(?:m[a-z]?)?\b/, "1150"],
  [/\b(h110|b150|h170|z170|b250|h270|z270)(?:m[a-z]?)?\b/, "1151"],
  [/\b(h310|b360|b365|h370|z370|z390)(?:m[a-z]?)?\b/, "1151v2"],
  [/\b(h410|b460|h470|z490|h510|b560|h570|z590)(?:m[a-z]?)?\b/, "1200"],
  [/\b(h610|b660|h670|z690|b760|z790)(?:m[a-z]?)?\b/, "1700"],
  [/\b(h810|b860|z890)(?:m[a-z]?)?\b/, "1851"],
  [/\b(a320|b350|x370|b450|x470|a520|b550|x570)(?:m[a-z]?)?\b/, "AM4"],
  [/\b(a620|b650|x670|b840|b850|x870)(?:m[a-z]?)?\b/, "AM5"],
];

const RAM_DO_SOCKET: Record<string, Ram[]> = {
  "775": ["DDR3"],
  "1155": ["DDR3"],
  "1150": ["DDR3"],
  "1151": ["DDR4"],
  "1151v2": ["DDR4"],
  "1200": ["DDR4"],
  "1700": ["DDR4", "DDR5"],
  "1851": ["DDR5"],
  AM4: ["DDR4"],
  AM5: ["DDR5"],
};

export const NOME_SOCKET: Record<string, string> = {
  "1151v2": "1151 (8ª/9ª geração)",
};

function socketExplicito(n: string): string | null {
  if (/\bam5\b/.test(n)) return "AM5";
  if (/\bam4\b/.test(n)) return "AM4";
  const m = n.match(/(?:^|\D)(775|1150|1151|1155|1200|1700|1851)(?:\D|$)/);
  return m ? m[1] : null;
}

function geracaoIntel(n: string): number | null {
  const m = n.match(/\bi[3579][\s-]*(\d{4,5})/);
  if (!m) return null;
  return m[1].length === 5 ? Number(m[1].slice(0, 2)) : Number(m[1][0]);
}

function socketDaGeracao(g: number): string | null {
  if (g <= 1) return null;
  if (g <= 3) return "1155";
  if (g === 4) return "1150";
  if (g <= 7) return "1151";
  if (g <= 9) return "1151v2";
  if (g <= 11) return "1200";
  if (g <= 14) return "1700";
  return null;
}

function infoProcessador(n: string): Pick<Peca, "socket" | "videoIntegrado" | "comCooler"> {
  const oem = /\b(oem|tray)\b/.test(n);
  if (/ryzen|athlon|\bamd\b/.test(n)) {
    const modelo = n.match(/ryzen\s*\d\s*(\d{4})([a-z]*)/);
    let socket = socketExplicito(n);
    if (!socket && modelo) socket = Number(modelo[1][0]) >= 7 ? "AM5" : "AM4";
    if (!socket && /athlon/.test(n)) socket = "AM4";
    const sufixo = modelo?.[2] ?? "";
    const videoIntegrado = socket === "AM5" ? !sufixo.includes("f") : /g/.test(sufixo) || /athlon/.test(n);
    return { socket: socket ?? undefined, videoIntegrado, comCooler: !oem };
  }
  const g = geracaoIntel(n);
  let socket = socketExplicito(n);
  if (socket === "1151" && g && g >= 8) socket = "1151v2";
  if (!socket && g) socket = socketDaGeracao(g);
  if (!socket && /core ultra/.test(n)) socket = "1851";
  const f = /\bi[3579][\s-]*\d{4,5}k?f\b/.test(n);
  // Intel sem caixa (OEM/tray) vem sem cooler; o "box" comum vem (menos os K).
  const k = /\bi[3579][\s-]*\d{4,5}k/.test(n);
  return { socket: socket ?? undefined, videoIntegrado: !f, comCooler: !oem && !k };
}

function infoPlaca(n: string): Pick<Peca, "sockets" | "rams" | "m2"> {
  let socket = socketExplicito(n);
  const chip = CHIPSETS.find(([re]) => re.test(n));
  if (chip && (!socket || (socket === "1151" && chip[1] === "1151v2"))) socket = chip[1];
  const sockets = socket ? [socket] : [];
  // Placas chinesas "6,7,8,9 geracao" aceitam as duas 1151.
  if (socket?.startsWith("1151") && /6\D{0,3}7\D{0,3}8\D{0,3}9/.test(n)) sockets.splice(0, 1, "1151", "1151v2");
  const ddr = [...n.matchAll(/ddr([345])/g)].map((m) => `DDR${m[1]}` as Ram);
  const rams = ddr.length ? Array.from(new Set(ddr)) : socket ? RAM_DO_SOCKET[socket] : undefined;
  const m2 = /m\.?2|nvme/.test(n) || ["1200", "1700", "1851", "AM4", "AM5", "1151v2"].includes(socket ?? "");
  return { sockets, rams, m2 };
}

function fonteMinimaDaPlaca(n: string): number {
  if (/rtx\s*[45]0[789]0|rx\s*[79]\d00|rx\s*6[789]00/.test(n)) return 650;
  if (/gt\s*\d{3,4}\b|gt\s*1030|\b710\b|\b730\b/.test(n) && !/gtx|rtx/.test(n)) return 350;
  return 500;
}

/** Separa um produto do estoque numa peca do montador (ou null). */
export function classificar(p: { codigo: string; nome: string; preco: number | string; foto_url: string | null }): Peca | null {
  const n = semAcento(p.nome);
  const base = { codigo: p.codigo, nome: p.nome, preco: Number(p.preco), foto_url: p.foto_url };
  if (!(base.preco > 0)) return null;
  const rgb = /\b(a?rgb|led)\b/.test(n);

  if (/^(cabo|adaptador|suporte|gaveta|case|dock|extensor|filtro|pasta|limpa|capa|bolsa|hub)\b/.test(n)) return null;

  if (/^(placa de video|gpu|processador grafico)\b/.test(n) || (/\b(geforce|radeon|rtx|gtx)\b/.test(n) && !/^placa mae/.test(n) && !/notebook/.test(n)))
    return { ...base, parte: "video", fonteMinima: fonteMinimaDaPlaca(n), rgb };
  if (/^processador\b/.test(n) && /intel|amd|ryzen|core|athlon|pentium|celeron|\bi[3579]\b/.test(n))
    return { ...base, parte: "cpu", ...infoProcessador(n) };
  if (/^placa[\s-]?mae\b/.test(n)) return { ...base, parte: "placa", ...infoPlaca(n) };
  if (/^memoria\b/.test(n) && !/note|sodimm|\bso-?dimm\b|cartao/.test(n)) {
    const ddr = n.match(/ddr([345])/);
    const gb = n.match(/(\d{1,2})\s*gb/);
    if (!ddr) return null;
    return { ...base, parte: "memoria", ram: `DDR${ddr[1]}` as Ram, gb: gb ? Number(gb[1]) : undefined, rgb };
  }
  if ((/^ssd\b/.test(n) || /^(unidade de disco rigido|hd interno|hd sata)\b/.test(n)) && !/externo|gaveta|case|notebook/.test(n))
    return { ...base, parte: "armazenamento", nvme: /nvme|m\.2/.test(n) };
  if (/^fonte\b/.test(n) && !/note|notebook|carregador|\b(5|9|12|19|19\.5|20)v\b|tipo-?c|usb|sfx/.test(n)) {
    const w = n.match(/(\d{3,4})\s*w\b/);
    if (!w && !/atx/.test(n)) return null;
    return { ...base, parte: "fonte", watts: w ? Number(w[1]) : undefined };
  }
  if (/^gabinete\b/.test(n)) return { ...base, parte: "gabinete", rgb, fans: /\bfans?\b|cooler|a?rgb/.test(n) && !/s\/ ?fan|sem fan/.test(n) };
  if (/processador|^water cooler|^air cooler/.test(n) && /cooler|fan/.test(n)) return { ...base, parte: "cooler", water: /water/.test(n), rgb };
  if (/^(cooler|kit cooler|fan)\b/.test(n)) {
    if (/notebook|note\b/.test(n)) return null;
    if (/gabinete|\bfan\b|kit|\d{2,3}\s*mm|\d{1,2}\s*cm|ring|storm/.test(n)) return { ...base, parte: "fans", rgb };
    return { ...base, parte: "cooler", rgb };
  }
  if (/^monitor\b/.test(n)) return { ...base, parte: "monitor" };
  if (/^kit\b.*\b(teclado|tecl)\b/.test(n)) return { ...base, parte: "teclado", kit: true };
  if (/^(teclado|tecl)\b/.test(n) && !/numerico/.test(n)) return { ...base, parte: "teclado" };
  if (/^mouse ?pad\b|^mousepad\b/.test(n)) return { ...base, parte: "mousepad", rgb };
  if (/^mouse\b/.test(n)) return { ...base, parte: "mouse", rgb };
  if (/^headset\b/.test(n) || (/^fone\b/.test(n) && /gamer|headset/.test(n)) || /^caixa de som\b/.test(n))
    return /tws/.test(n) || (/bluetooth/.test(n) && !/gamer/.test(n)) ? null : { ...base, parte: "audio", rgb };
  if (/^cadeira\b/.test(n)) return { ...base, parte: "cadeira" };
  if (/^mesa\b/.test(n) && /gamer|escritorio|computador|escrivaninha/.test(n)) return { ...base, parte: "mesa" };
  return null;
}

export function classificarCatalogo(itens: { codigo: string; nome: string; preco: number | string; foto_url: string | null }[]) {
  const vistos = new Set<string>();
  const pecas: Peca[] = [];
  for (const p of itens) {
    if (vistos.has(p.codigo)) continue;
    vistos.add(p.codigo);
    const peca = classificar(p);
    if (peca) pecas.push(peca);
  }
  return pecas.sort((a, b) => a.preco - b.preco);
}

// ---- Passos ----

export type Passo = {
  id: Parte | "extras" | "resumo";
  titulo: string;
  curto: string;
  texto: string;
};

export const PASSOS_CPU: Passo[] = [
  { id: "cpu", titulo: "Processador", curto: "Processador", texto: "O cérebro do PC. Ele define quais placas-mãe e memórias servem." },
  { id: "placa", titulo: "Placa-mãe", curto: "Placa-mãe", texto: "Onde todas as peças se encaixam. Só mostramos as que servem no seu processador." },
  { id: "memoria", titulo: "Memória RAM", curto: "Memória", texto: "Deixa o PC rápido com vários programas e jogos abertos. Duas memórias iguais rendem mais." },
  { id: "armazenamento", titulo: "SSD", curto: "SSD", texto: "Onde ficam o Windows, os jogos e os arquivos. SSD liga o PC em segundos." },
  { id: "video", titulo: "Placa de vídeo", curto: "Vídeo", texto: "A peça mais importante para jogos: quanto melhor a placa, mais bonito e fluido o jogo." },
  { id: "cooler", titulo: "Cooler do processador", curto: "Cooler", texto: "Mantém o processador frio e o PC silencioso." },
  { id: "fonte", titulo: "Fonte", curto: "Fonte", texto: "Dá energia para tudo. Só deixamos escolher fontes com força para as suas peças." },
  { id: "gabinete", titulo: "Gabinete", curto: "Gabinete", texto: "A casa do seu PC. Vidro e fans RGB deixam o setup com cara de gamer." },
];

export const PASSO_EXTRAS: Passo = {
  id: "extras",
  titulo: "Periféricos",
  curto: "Periféricos",
  texto: "Opcional. Complete o setup ou pule direto para o resumo.",
};

export const PASSO_RESUMO: Passo = { id: "resumo", titulo: "Resumo", curto: "Resumo", texto: "" };

export const PASSOS: Passo[] = [...PASSOS_CPU, PASSO_EXTRAS, PASSO_RESUMO];

export const EXTRAS: { id: Parte; titulo: string }[] = [
  { id: "monitor", titulo: "Monitor" },
  { id: "teclado", titulo: "Teclado" },
  { id: "mouse", titulo: "Mouse" },
  { id: "audio", titulo: "Headset e som" },
  { id: "mousepad", titulo: "Mousepad" },
  { id: "fans", titulo: "Fans extras" },
  { id: "cadeira", titulo: "Cadeira" },
  { id: "mesa", titulo: "Mesa" },
];

export const NOME_PARTE: Record<Parte, string> = {
  cpu: "Processador",
  placa: "Placa-mãe",
  memoria: "Memória",
  armazenamento: "SSD",
  video: "Placa de vídeo",
  cooler: "Cooler",
  fonte: "Fonte",
  gabinete: "Gabinete",
  monitor: "Monitor",
  teclado: "Teclado",
  mouse: "Mouse",
  audio: "Headset / som",
  mousepad: "Mousepad",
  fans: "Fans extras",
  cadeira: "Cadeira",
  mesa: "Mesa",
};

/** Nome da parte no meio da frase ("a memória", "o SSD"). */
export function nomeMinusculo(parte: Parte) {
  return parte === "armazenamento" ? "SSD" : NOME_PARTE[parte].toLowerCase();
}

export const PARTES_CPU: Parte[] = ["cpu", "placa", "memoria", "armazenamento", "video", "cooler", "fonte", "gabinete"];

// ---- Montagem ----

/**
 * Escolha de cada parte: a peca (com quantidade), "loja" (a loja indica: nao sabe
 * escolher ou nao tem compativel no estoque), "tenho" (o cliente ja tem a peca, ex.:
 * uma fonte em casa) ou "sem" (usa o video/cooler que vem no processador).
 */
export type Escolha = { codigo: string; qtd: number } | "loja" | "tenho" | "sem";
export type Montagem = Partial<Record<Parte, Escolha>>;

export function pecaEscolhida(m: Montagem, parte: Parte, porCodigo: Map<string, Peca>) {
  const e = m[parte];
  return e && typeof e === "object" ? porCodigo.get(e.codigo) ?? null : null;
}

/**
 * Por que esta peca nao serve na montagem atual (ou null se serve).
 * Compara com o que ja foi escolhido nas outras partes.
 */
export function motivoIncompativel(p: Peca, m: Montagem, porCodigo: Map<string, Peca>): string | null {
  const cpu = pecaEscolhida(m, "cpu", porCodigo);
  const placa = pecaEscolhida(m, "placa", porCodigo);
  const video = pecaEscolhida(m, "video", porCodigo);
  const nomeSocket = (s?: string) => (s ? NOME_SOCKET[s] ?? s : "?");

  // Cada peca so e barrada pelas que vem ANTES dela nos passos (o processador nunca e
  // barrado). Trocar uma peca de cima tira da montagem o que deixou de servir embaixo
  // (limparIncompativeis), em vez de travar a troca.
  if (p.parte === "placa") {
    if (cpu?.socket && p.sockets?.length && !p.sockets.includes(cpu.socket))
      return `Encaixe ${p.sockets.map(nomeSocket).join("/")}; o processador é ${nomeSocket(cpu.socket)}`;
  }
  if (p.parte === "memoria") {
    const rams = placa?.rams ?? (cpu?.socket ? RAM_DO_SOCKET[cpu.socket] : undefined);
    if (rams && p.ram && !rams.includes(p.ram)) return `É ${p.ram}; ${placa ? "a placa-mãe" : "o processador"} usa ${rams.join(" ou ")}`;
  }
  if (p.parte === "fonte") {
    const minimo = video?.fonteMinima ?? 300;
    if (p.watts && p.watts < minimo) return `${p.watts}W é pouco: ${video ? "esta placa de vídeo" : "o PC"} pede ${minimo}W ou mais`;
  }
  return null;
}

/** Aviso que nao impede a escolha (ex.: SSD NVMe numa placa sem M.2). */
export function avisoPeca(p: Peca, m: Montagem, porCodigo: Map<string, Peca>): string | null {
  const placa = pecaEscolhida(m, "placa", porCodigo);
  if (p.parte === "armazenamento" && p.nvme && placa && !placa.m2) return "Precisa de encaixe M.2, que esta placa-mãe não tem";
  return null;
}

/** A parte e obrigatoria nesta montagem? */
export function obrigatoria(parte: Parte, m: Montagem, porCodigo: Map<string, Peca>) {
  const cpu = pecaEscolhida(m, "cpu", porCodigo);
  if (parte === "video") return cpu ? cpu.videoIntegrado === false : false;
  if (parte === "cooler") return cpu ? cpu.comCooler === false : false;
  return PARTES_CPU.includes(parte);
}

/** Tira da montagem o que deixou de servir depois de uma troca. Devolve as partes tiradas. */
export function limparIncompativeis(m: Montagem, porCodigo: Map<string, Peca>): { montagem: Montagem; tiradas: Parte[] } {
  const nova: Montagem = { ...m };
  const tiradas: Parte[] = [];
  for (const parte of ["placa", "memoria", "fonte"] as Parte[]) {
    const p = pecaEscolhida(nova, parte, porCodigo);
    if (p && motivoIncompativel(p, { ...nova, [parte]: undefined }, porCodigo)) {
      delete nova[parte];
      tiradas.push(parte);
    }
  }
  // "Sem placa de video" / "cooler da caixa" deixam de valer se o novo processador nao tem.
  const cpu = pecaEscolhida(nova, "cpu", porCodigo);
  if (nova.video === "sem" && cpu?.videoIntegrado === false) {
    delete nova.video;
    tiradas.push("video");
  }
  if (nova.cooler === "sem" && cpu?.comCooler === false) {
    delete nova.cooler;
    tiradas.push("cooler");
  }
  return { montagem: nova, tiradas };
}

export function itensDaMontagem(m: Montagem, porCodigo: Map<string, Peca>) {
  const itens: { parte: Parte; peca: Peca; qtd: number }[] = [];
  for (const parte of [...PARTES_CPU, ...EXTRAS.map((e) => e.id)]) {
    const e = m[parte];
    if (e && typeof e === "object") {
      const peca = porCodigo.get(e.codigo);
      if (peca) itens.push({ parte, peca, qtd: e.qtd });
    }
  }
  return itens;
}

export function totalMontagem(m: Montagem, porCodigo: Map<string, Peca>) {
  return itensDaMontagem(m, porCodigo).reduce((s, i) => s + i.peca.preco * i.qtd, 0);
}

/** Partes da CPU que a loja vai indicar (escolhidas como "a loja indica" ou que faltaram). */
export function partesComALoja(m: Montagem, porCodigo: Map<string, Peca>): Parte[] {
  return PARTES_CPU.filter((parte) => {
    const e = m[parte];
    if (e === "loja") return true;
    if (e === "sem" || e === "tenho" || (e && typeof e === "object")) return false;
    return obrigatoria(parte, m, porCodigo);
  });
}

/** Partes da CPU que o cliente ja tem. */
export function partesQueTenho(m: Montagem): Parte[] {
  return PARTES_CPU.filter((parte) => m[parte] === "tenho");
}

/** Mensagem do WhatsApp: a lista escrita (a loja le sem abrir nada) + o link com as fotos. */
export function mensagemMontagem(m: Montagem, porCodigo: Map<string, Peca>, link: string) {
  const itens = itensDaMontagem(m, porCodigo);
  const linha = (i: (typeof itens)[number]) =>
    `- ${NOME_PARTE[i.parte]}: ${i.qtd > 1 ? `${i.qtd}x ` : ""}${nomeBonito(i.peca.nome)} (cód. ${i.peca.codigo}) - ${formatarPreco(i.peca.preco * i.qtd)}`;
  const cpu = itens.filter((i) => PARTES_CPU.includes(i.parte));
  const extras = itens.filter((i) => !PARTES_CPU.includes(i.parte));
  const loja = partesComALoja(m, porCodigo);
  const sem = PARTES_CPU.filter((p) => m[p] === "sem");
  const tenho = partesQueTenho(m);
  const texto = [
    "Olá! Montei meu PC no site da Info In Time e quero finalizar a compra.",
    "",
    "*PC (CPU)*",
    ...cpu.map(linha),
    ...loja.map((p) => `- ${NOME_PARTE[p]}: quero que a loja me indique`),
    ...tenho.map((p) => `- ${NOME_PARTE[p]}: já tenho (não precisa incluir)`),
    ...sem.map((p) => `- ${NOME_PARTE[p]}: ${p === "video" ? "vou usar o vídeo do processador" : "vou usar o cooler que vem com o processador"}`),
  ];
  if (extras.length) texto.push("", "*Periféricos*", ...extras.map(linha));
  if (loja.length)
    texto.push("", `Pode me indicar ${loja.length > 1 ? "as opções" : "uma opção"} de ${loja.map(nomeMinusculo).join(", ")}? Se não tiver na loja, dá para encomendar?`);
  texto.push(
    "",
    `*Total estimado: ${formatarPreco(totalMontagem(m, porCodigo))}*${loja.length ? " (sem as peças que a loja vai indicar)" : ""}`,
    "",
    `Ver o PC montado com as fotos: ${link}`,
  );
  return texto.join("\n");
}
