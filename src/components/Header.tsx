import Link from "next/link";
import Image from "next/image";
import { getCategorias, getConteudo, categoriaBonita, slugCategoria, CATEGORIA_USADOS } from "@/lib/site";
import { escolherLoja } from "@/lib/lojas";
import { IconeBusca, IconeWhatsApp } from "./Icones";
import MenuMobile from "./MenuMobile";
import ChipsCategorias from "./ChipsCategorias";
import { BotaoCarrinho } from "./carrinho/Carrinho";

// Menu em ordem alfabetica.
const NAV = [
  { href: "/assistencia-tecnica", label: "Assistência técnica" },
  { href: "/#lojas", label: "Lojas" },
  { href: "/monte-seu-pc", label: "Monte seu PC" },
  { href: "/nossa-historia", label: "Nossa história" },
  { href: "/produtos", label: "Produtos" },
];

export default async function Header() {
  const [conteudo, categorias] = await Promise.all([getConteudo(), getCategorias()]);
  const zap = "Olá! Vim pelo site da Info In Time.";
  const principais = categorias.filter((c) => c.categoria !== "OUTROS").slice(0, 12);
  // As 12 categorias com mais produtos, exibidas em ordem alfabetica.
  const itensCategoria = principais
    .map((c) => ({
      href: `/produtos?cat=${slugCategoria(c.categoria)}`,
      cat: c.categoria,
      label: categoriaBonita(c.categoria),
    }))
    // Usados fica fixo na frente (getCategorias ja traz ela no topo da lista).
    .sort((a, b) =>
      Number(b.cat === CATEGORIA_USADOS) - Number(a.cat === CATEGORIA_USADOS) ||
      a.label.localeCompare(b.label, "pt-BR", { sensitivity: "base" }),
    );

  return (
    <header className="sticky top-0 z-40">
      <div className="fundo-marca text-white">
        <p className="hidden border-b border-white/10 px-4 py-1.5 text-center text-[13px] text-white/75 sm:block">
          Entrega rápida em Volta Redonda, Barra Mansa, Pinheiral e Arrozal
        </p>

        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3 sm:gap-5">
          <MenuMobile nav={NAV} categorias={itensCategoria} zap={zap} logo={conteudo.logo_url} />

          <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="Info In Time, página inicial">
            {conteudo.logo_url ? (
              <Image
                src={conteudo.logo_url}
                alt=""
                width={48}
                height={48}
                sizes="48px"
                preload
                className="size-10 rounded-full ring-2 ring-white/15 transition-transform duration-300 group-hover:rotate-[-8deg] sm:size-12"
              />
            ) : null}
            <span className="hidden text-[22px] font-extrabold leading-none estreito sm:block lg:hidden xl:block">Info In Time</span>
          </Link>

          <form action="/produtos" className="relative min-w-0 flex-1 lg:max-w-xl">
            <label htmlFor="busca-topo" className="sr-only">
              Buscar produtos
            </label>
            <input
              id="busca-topo"
              name="q"
              type="search"
              placeholder="Buscar produtos"
              className="h-11 w-full text-ellipsis rounded-full border-0 bg-white pl-5 pr-12 text-[15px] text-texto shadow-[inset_0_0_0_1px_rgb(10_42_92/0.08)] transition-shadow placeholder:text-suave/80 focus:outline-none focus-visible:shadow-[0_0_0_4px_rgb(255_198_26/0.55)]"
            />
            <button
              type="submit"
              className="absolute right-1 top-1 flex size-9 items-center justify-center rounded-full bg-vermelho text-white transition-transform hover:scale-105 active:scale-95"
            >
              <IconeBusca />
              <span className="sr-only">Buscar</span>
            </button>
          </form>

          <nav className="ml-auto hidden items-center gap-1 lg:flex">
            {NAV.filter((n) => n.href !== "/produtos").map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className="relative whitespace-nowrap px-2 py-2 text-[15px] font-medium text-white/85 transition-colors after:absolute after:inset-x-2 xl:px-3 xl:after:inset-x-3 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-amarelo after:transition-transform hover:text-white hover:after:scale-x-100"
              >
                {n.label}
              </Link>
            ))}
          </nav>

          <BotaoCarrinho />

          <a {...escolherLoja(zap)} className="button button--zap shrink-0 max-sm:px-3" aria-label="WhatsApp">
            <IconeWhatsApp />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
        </div>
      </div>

      <div className="faixa-logo" />

      {principais.length > 0 && (
        <nav aria-label="Categorias" className="border-b border-linha bg-white/90 text-texto backdrop-blur-md">
          <ChipsCategorias categorias={itensCategoria} />
        </nav>
      )}
    </header>
  );
}
