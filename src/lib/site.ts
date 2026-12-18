import "server-only";
import { rpc, select, TAG_CATALOGO, TAG_SITE } from "./db";
import { CATEGORIA_USADOS } from "./formatar";

export type Produto = {
  codigo: string;
  nome: string;
  marca: string | null;
  preco: number;
  categoria: string;
  foto_url: string | null;
  total: number;
  /** So os usados (it_site_usados) tem estes tres; no Shop 9 vem null. */
  descricao?: string | null;
  parcelas?: number | null;
  valor_parcela?: number | string | null;
};

export type Banner = {
  id: number;
  titulo: string | null;
  imagem_desktop: string;
  imagem_mobile: string | null;
  link: string | null;
  ordem: number;
  ativo: boolean;
  inicio: string | null;
  fim: string | null;
};

export type Destaque = { codigo: string; ordem: number; rotulo: string | null; ativo: boolean };

export type Conteudo = {
  logo_url: string;
  foto_familia_url: string;
  historia_titulo: string;
  historia_texto: string;
  whatsapp: string;
  produtos_ocultos: string;
};

const LOGO_LOCAL = "/logo.webp";

const CONTEUDO_PADRAO: Conteudo = {
  logo_url: LOGO_LOCAL,
  foto_familia_url: "",
  historia_titulo: "Há 30 anos cuidando da informática do Sul Fluminense",
  historia_texto: "",
  whatsapp: "5524988138858",
  produtos_ocultos: "",
};

// Catalogo: cache de 5 min. A carga do Shop 9 e diaria, entao 5 min nao muda nada
// para o cliente e poupa o banco.
const CACHE_CATALOGO = { revalidate: 300, tags: [TAG_CATALOGO] };
const CACHE_SITE = { revalidate: 300, tags: [TAG_SITE] };

// So o Storage do Supabase passa pelo otimizador de imagens (next.config.ts). Logo vindo de
// outro lugar (ex.: o CDN do site antigo, cdn.guiase.net) usa o arquivo local em /public.
function logoSeguro(url: string) {
  if (url.startsWith("/")) return url;
  try {
    return new URL(url).hostname === new URL(process.env.SUPABASE_URL || "http://x").hostname ? url : LOGO_LOCAL;
  } catch {
    return LOGO_LOCAL;
  }
}

export async function getConteudo(): Promise<Conteudo> {
  try {
    const rows = await select<{ chave: string; valor: string | null }[]>(
      "it_site_conteudo?select=chave,valor",
      CACHE_SITE,
    );
    const c = { ...CONTEUDO_PADRAO };
    for (const r of rows) {
      if (r.chave in c && r.valor != null) (c as Record<string, string>)[r.chave] = r.valor;
    }
    c.logo_url = c.logo_url ? logoSeguro(c.logo_url) : LOGO_LOCAL;
    return c;
  } catch {
    return CONTEUDO_PADRAO;
  }
}

export async function getBannersAtivos(): Promise<Banner[]> {
  try {
    const rows = await select<Banner[]>("it_site_banners?select=*&ativo=eq.true&order=ordem.asc,id.asc", CACHE_SITE);
    const agora = Date.now();
    return rows.filter(
      (b) => (!b.inicio || Date.parse(b.inicio) <= agora) && (!b.fim || Date.parse(b.fim) > agora),
    );
  } catch {
    return [];
  }
}

export async function buscarProdutos(opts: {
  busca?: string;
  categoria?: string;
  pagina?: number;
  porPagina?: number;
  ordem?: string;
}): Promise<{ itens: Produto[]; total: number; erro?: boolean }> {
  // erro = a consulta ao banco falhou. A tela usa isso para nao dizer "nenhum produto"
  // quando na verdade nao deu para consultar.
  const porPagina = opts.porPagina ?? 24;
  const pagina = Math.max(1, opts.pagina ?? 1);
  const termo = opts.busca?.trim();
  if (termo) {
    // Com busca: primeiro o que a busca da Bianca acha (relevancia, sinonimos,
    // "sem fio"), depois o que so a busca por palavra acha. Pagina em memoria.
    let simplesFalhou = false;
    const [viaBianca, simples] = await Promise.all([
      buscarComoBianca(termo, opts.categoria),
      rpc<Produto[]>(
        "it_site_catalogo",
        { p_busca: termo, p_categoria: opts.categoria || null, p_limite: 300, p_offset: 0, p_codigos: null, p_ordem: "relevancia" },
        CACHE_CATALOGO,
      ).catch((e) => {
        console.error(e);
        simplesFalhou = true;
        return [] as Produto[];
      }),
    ]);
    const vistos = new Set<string>();
    let todos = [...(viaBianca ?? []), ...simples].filter((p) => !vistos.has(p.codigo) && vistos.add(p.codigo));
    todos = soOEquipamento(termo, todos);
    if (opts.ordem === "menor_preco") todos = todos.sort((a, b) => a.preco - b.preco);
    else if (opts.ordem === "maior_preco") todos = todos.sort((a, b) => b.preco - a.preco);
    // Ordem padrao: com foto primeiro, mantendo a relevancia da busca dentro de cada grupo.
    // Sem foto so passa na frente quando o cliente escolhe ordenar por preco.
    else todos = [...todos.filter((p) => p.foto_url), ...todos.filter((p) => !p.foto_url)];
    const ini = (pagina - 1) * porPagina;
    return { itens: todos.slice(ini, ini + porPagina), total: todos.length, erro: simplesFalhou && !todos.length };
  }
  try {
    const itens = await rpc<Produto[]>(
      "it_site_catalogo",
      {
        p_busca: opts.busca?.trim() || null,
        p_categoria: opts.categoria || null,
        p_limite: porPagina,
        p_offset: (pagina - 1) * porPagina,
        p_codigos: null,
        p_ordem: opts.ordem || "relevancia",
      },
      CACHE_CATALOGO,
    );
    return { itens, total: itens[0]?.total ?? 0 };
  } catch (e) {
    console.error(e);
    return { itens: [], total: 0, erro: true };
  }
}

// Busca que comeca pelo nome de um equipamento ("impressoras", "impressora epson",
// "monitor 24") quer o EQUIPAMENTO. A busca da Bianca e larga de proposito e tambem
// devolve o que so cita o equipamento ("CABO USB P/ IMPR", "REFIL TINTA" compativel
// com a impressora). No WhatsApp a Bianca recorta isso no n8n ("Recorte de Categoria",
// "Filtrar Produtos") antes de responder; o site recebia a lista crua e misturava tudo.
// Aqui ficam so os produtos cujo nome COMECA pelo equipamento. Se a loja nao tiver
// nenhum em estoque, a lista fica como veio (os acessorios ainda ajudam o cliente).
// Quem quer o acessorio escreve ele primeiro ("cabo impressora", "tinta impressora")
// e nao passa por este recorte.
const EQUIPAMENTOS: string[][] = [
  ["impressora", "impressoras", "multifuncional", "multifuncionais"],
  ["notebook", "notebooks", "note", "notes"],
  ["monitor", "monitores"],
  ["computador", "computadores"],
  ["nobreak", "nobreaks"],
  ["estabilizador", "estabilizadores"],
];

function semAcento(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function primeiraPalavra(s: string) {
  return semAcento(s).match(/[a-z0-9]+/)?.[0] ?? "";
}

export function soOEquipamento<T extends { nome: string }>(termo: string, itens: T[]): T[] {
  const grupo = EQUIPAMENTOS.find((g) => g.includes(primeiraPalavra(termo)));
  if (!grupo) return itens;
  const equipamentos = itens.filter((p) => grupo.includes(primeiraPalavra(p.nome)));
  return equipamentos.length ? equipamentos : itens;
}

// Busca do site = mesma funcao da Bianca (it_buscar_produto): sinonimos, "sem fio",
// erro de digitacao e relevancia. Ela devolve os codigos na ordem certa; os dados
// de vitrine (categoria, foto, produtos ocultos) vem da it_site_catalogo.
// Devolve null se a busca da Bianca falhar ou nao achar nada, e o site cai na
// busca simples por palavra.
async function buscarComoBianca(termo: string, categoria?: string): Promise<Produto[] | null> {
  try {
    const [pol] = await rpc<{ filiais: number[] | null; tabela: number; minimo: number; teto: number }[]>(
      "it_site_politica",
      {},
      CACHE_CATALOGO,
    );
    if (!pol) return null;
    const achados = await rpc<{ sku: string }[]>(
      "it_buscar_produto",
      {
        p_termo: termo.slice(0, 80),
        p_limite: 300,
        p_filiais: pol.filiais,
        p_tabela_preco: pol.tabela,
        p_estoque_minimo: pol.minimo,
        p_estoque_teto: pol.teto,
      },
      CACHE_CATALOGO,
    );
    const codigos = Array.from(new Set(achados.map((a) => String(a.sku))));
    if (!codigos.length) return null;
    const itens = await rpc<Produto[]>(
      "it_site_catalogo",
      { p_busca: null, p_categoria: categoria || null, p_limite: codigos.length, p_offset: 0, p_codigos: codigos, p_ordem: "relevancia" },
      CACHE_CATALOGO,
    );
    return itens.length ? itens : null;
  } catch (e) {
    console.error(e);
    return null;
  }
}

export async function produtosPorCodigo(codigos: string[]): Promise<Produto[]> {
  if (!codigos.length) return [];
  try {
    return await rpc<Produto[]>(
      "it_site_catalogo",
      { p_busca: null, p_categoria: null, p_limite: codigos.length, p_offset: 0, p_codigos: codigos, p_ordem: "relevancia" },
      CACHE_CATALOGO,
    );
  } catch (e) {
    console.error(e);
    return [];
  }
}

// Estoque inteiro do site (o mesmo do catalogo), para o montador de PC separar as pecas.
export async function catalogoCompleto(): Promise<{ itens: Produto[]; erro?: boolean }> {
  try {
    const itens = await rpc<Produto[]>(
      "it_site_catalogo",
      { p_busca: null, p_categoria: null, p_limite: 3000, p_offset: 0, p_codigos: null, p_ordem: "relevancia" },
      CACHE_CATALOGO,
    );
    // Usado nao entra no montador: e unidade unica, sem garantia de peca nova.
    return { itens: itens.filter((p) => p.categoria !== CATEGORIA_USADOS) };
  } catch (e) {
    console.error(e);
    return { itens: [], erro: true };
  }
}

export async function getProduto(codigo: string): Promise<Produto | null> {
  const r = await produtosPorCodigo([codigo]);
  return r[0] ?? null;
}

// Usados sempre em primeiro: sao poucos itens e sumiriam das listas por contagem.
export async function getCategorias(): Promise<{ categoria: string; n: number }[]> {
  try {
    const cats = await rpc<{ categoria: string; n: number }[]>("it_site_categorias", {}, CACHE_CATALOGO);
    return [...cats.filter((c) => c.categoria === CATEGORIA_USADOS), ...cats.filter((c) => c.categoria !== CATEGORIA_USADOS)];
  } catch {
    return [];
  }
}

// Destaques escolhidos no /admin. Produto que saiu do estoque some sozinho, porque
// a lista passa pela mesma regra de estoque da Bianca. Se ninguem escolheu nada
// ainda, mostra produtos com foto para a vitrine nunca ficar vazia.
export async function getDestaques(limite = 12): Promise<{ produto: Produto; rotulo: string | null }[]> {
  let escolhidos: Destaque[] = [];
  try {
    escolhidos = await select<Destaque[]>("it_site_destaques?select=*&ativo=eq.true&order=ordem.asc", CACHE_SITE);
  } catch {
    escolhidos = [];
  }
  if (escolhidos.length) {
    const prods = await produtosPorCodigo(escolhidos.map((d) => d.codigo));
    const mapa = new Map(prods.map((p) => [p.codigo, p]));
    return escolhidos
      .filter((d) => mapa.has(d.codigo))
      .slice(0, limite)
      .map((d) => ({ produto: mapa.get(d.codigo)!, rotulo: d.rotulo }));
  }
  const { itens } = await buscarProdutos({ porPagina: limite });
  return itens.filter((p) => p.foto_url).map((produto) => ({ produto, rotulo: null }));
}

// ---- formatacao (em lib/formatar.ts, que o navegador tambem usa) ----

export { formatarPreco, nomeBonito, categoriaBonita, slugCategoria, CATEGORIA_USADOS, ehUsado, textoParcelas } from "./formatar";

export function linkWhatsApp(numero: string, texto: string) {
  const n = numero.replace(/\D/g, "");
  return `https://wa.me/${n}?text=${encodeURIComponent(texto)}`;
}
