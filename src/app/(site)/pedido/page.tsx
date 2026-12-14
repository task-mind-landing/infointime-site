import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { IconeCaixa } from "@/components/Icones";
import { codificarPedido, lerPedido } from "@/lib/links";
import { montarPedido, resumoPedido, totalPedido } from "@/lib/pedido";
import { formatarPreco, nomeBonito } from "@/lib/site";
import { classificar, NOME_PARTE, nomeMinusculo, PARTES_CPU, type Parte } from "@/lib/montador";

// Pagina do link que vai no fim da mensagem do carrinho. Quem abre e a loja (ou o
// proprio cliente): a lista do pedido com a foto de cada produto. A previa do
// WhatsApp usa as tags abaixo, com a imagem de /pedido/imagem (todas as fotos).

// Com pc=1 o link veio do montador (/monte-seu-pc): o titulo vira "PC montado no
// site", cada peca mostra a parte (Processador, Placa-mae...) e "loja" lista as
// partes que o cliente pediu para a loja indicar.
type Busca = Promise<{ i?: string | string[]; pc?: string; loja?: string; tenho?: string }>;

function lerLoja(v?: string): Parte[] {
  return (v ?? "").split(",").filter((p): p is Parte => (PARTES_CPU as string[]).includes(p));
}

export async function generateMetadata({ searchParams }: { searchParams: Busca }): Promise<Metadata> {
  const busca = await searchParams;
  const linhas = lerPedido(busca.i);
  if (!linhas.length) return { title: "Pedido", robots: { index: false } };
  const itens = await montarPedido(linhas);
  const resumo = resumoPedido(itens);
  const pc = busca.pc === "1";
  const titulo = pc ? "PC montado no site da Info In Time" : resumo.titulo;
  const descricao = resumo.descricao;
  const i = codificarPedido(linhas);
  return {
    title: titulo,
    description: descricao,
    // Fora do Google, mas sem bloquear no robots.txt: o WhatsApp precisa ler a pagina.
    robots: { index: false, follow: true },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: "Info In Time",
      title: titulo,
      description: descricao,
      url: `/pedido?i=${i}${pc ? "&pc=1" : ""}`,
      images: [{ url: `/pedido/imagem?i=${i}`, width: 1200, height: 630, type: "image/jpeg", alt: titulo }],
    },
  };
}

export default async function PaginaPedido({ searchParams }: { searchParams: Busca }) {
  const busca = await searchParams;
  const linhas = lerPedido(busca.i);
  const pc = busca.pc === "1";
  const loja = pc ? lerLoja(busca.loja) : [];
  const tenho = pc ? lerLoja(busca.tenho) : [];
  const itens = await montarPedido(linhas);
  const achados = itens.filter((i) => i.produto);

  if (!achados.length) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl font-extrabold text-marinho">Pedido não encontrado</h1>
        <p className="mt-3 text-suave">Este link de pedido está incompleto ou os produtos saíram do site.</p>
        <Link href="/produtos" className="button button--lg mt-8 inline-flex">Ver produtos</Link>
      </div>
    );
  }

  const { titulo: tituloPedido } = resumoPedido(itens);
  const titulo = pc ? "PC montado no site" : tituloPedido;
  const parteDe = (p: NonNullable<(typeof itens)[number]["produto"]>) => {
    const peca = pc ? classificar(p) : null;
    return peca ? NOME_PARTE[peca.parte] : null;
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pt-6 pb-16">
      <p className="text-sm text-suave">{pc ? "Monte seu PC Gamer" : "Pedido montado no site"}</p>
      <h1 className="mt-1 text-3xl font-extrabold text-marinho sm:text-4xl">{titulo}</h1>

      <ol className="mt-6 divide-y divide-linha rounded-cartao bg-white shadow-suave ring-1 ring-linha/70">
        {itens.map(({ codigo, qtd, produto: p }) => (
          <li key={codigo} className="flex items-center gap-4 p-4">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f1f5fb] sm:size-28">
              {p?.foto_url ? (
                <Image
                  src={p.foto_url}
                  alt={nomeBonito(p.nome)}
                  width={256}
                  height={256}
                  sizes="112px"
                  className="size-full object-contain mix-blend-multiply"
                />
              ) : (
                <IconeCaixa className="size-10 text-linha" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              {p ? (
                <>
                  {parteDe(p) ? <p className="text-xs font-bold uppercase tracking-wide text-azul">{parteDe(p)}</p> : null}
                  <Link href={`/produtos/${encodeURIComponent(codigo)}`} className="font-semibold text-texto hover:text-azul">
                    {nomeBonito(p.nome)}
                  </Link>
                  <p className="text-sm text-suave">Código {codigo}</p>
                  <p className="mt-1 text-sm text-suave">
                    {qtd}x {formatarPreco(Number(p.preco))}
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-texto">Código {codigo}</p>
                  <p className="text-sm text-suave">{qtd}x · produto fora do site no momento</p>
                </>
              )}
            </div>
            {p ? (
              <p className="shrink-0 text-lg font-extrabold text-marinho estreito">
                {formatarPreco(Number(p.preco) * qtd)}
              </p>
            ) : null}
          </li>
        ))}
      </ol>

      {loja.length ? (
        <p className="mt-4 rounded-cartao bg-amarelo/15 px-4 py-3 text-[15px] text-marinho ring-1 ring-amarelo/60">
          O cliente pediu para a loja indicar: <b>{loja.map(nomeMinusculo).join(", ")}</b>.
        </p>
      ) : null}
      {tenho.length ? (
        <p className="mt-3 rounded-cartao bg-white px-4 py-3 text-[15px] text-marinho ring-1 ring-linha">
          O cliente já tem: <b>{tenho.map(nomeMinusculo).join(", ")}</b> (não entra no pedido).
        </p>
      ) : null}

      <div className="mt-4 flex items-baseline justify-between px-1">
        <span className="text-suave">Total estimado</span>
        <span className="text-3xl font-extrabold text-marinho estreito">{formatarPreco(totalPedido(itens))}</span>
      </div>
      <p className="mt-2 px-1 text-sm text-suave">
        Preços atuais do site. Preço e estoque são confirmados pela loja na conversa do WhatsApp.
      </p>
    </div>
  );
}
