import Link from "next/link";
import Image, { getImageProps } from "next/image";
import type { Slide } from "./HeroCarousel";
import { IconeCaixa, IconeCaminhao, IconeSeta, IconeTelefone, IconeWhatsApp } from "./Icones";
import { formatarPreco, type Banner } from "@/lib/site";
import { escolherLoja } from "@/lib/lojas";

// Os banners fixos do topo da home: os 3 SSDs do Natal, o Monte seu PC gamer e os 3 da loja. As fotos ficam em /public/banners (fotos do
// catalogo recortadas; processador, notebook e impressora laser sao desenhos, porque
// o catalogo nao tem foto deles). A loja ainda pode subir banners de imagem no /admin:
// eles entram depois destes.

// Mesma altura em todos os slides, para o carrossel nao pular. O pb deixa espaco para
// a faixa de vantagens, que sobe 56px por cima do banner (-mt-14 na home).
const SLIDE = "relative h-[620px] overflow-hidden sm:h-[600px] lg:h-[560px]";
const MIOLO = "mx-auto h-full max-w-7xl px-4 pb-24 md:px-16 xl:px-4";

function Cartao({
  src,
  alt = "",
  className = "",
  tamanho = 192,
  atraso,
}: {
  src: string;
  alt?: string;
  className?: string;
  tamanho?: number;
  atraso?: number;
}) {
  return (
    <div
      style={atraso ? { animationDelay: `${atraso}ms` } : undefined}
      className={`rounded-2xl bg-white p-2 shadow-[0_24px_50px_-18px_rgb(0_0_0/0.55)] sm:rounded-3xl sm:p-4 ${className}`}>
      <Image src={src} alt={alt} width={256} height={256} sizes={`${tamanho}px`} className="size-full object-contain" />
    </div>
  );
}

function SlideProdutos() {
  const fotos = [
    { src: "/banners/placa-de-video.webp", alt: "Placa de vídeo", pos: "left-[6%] top-[2%] rotate-[-6deg]" },
    { src: "/banners/roteador.webp", alt: "Roteador Wi-Fi", pos: "right-[2%] top-[10%] rotate-[5deg]" },
    { src: "/banners/ssd.webp", alt: "SSD", pos: "left-[18%] bottom-[0%] rotate-[3deg]" },
    { src: "/banners/processador.webp", alt: "Processador", pos: "right-[14%] bottom-[6%] rotate-[-4deg]" },
  ];
  return (
    <div className={`fundo-marca text-white ${SLIDE}`}>
      <div className={`${MIOLO} grid content-center items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12`}>
        <div>
          <span className="faixa-curta" />
          <h1 className="mt-5 text-[36px] font-extrabold leading-[1.05] sm:text-6xl lg:mt-6 lg:text-[64px]">
            A maior loja de informática do Sul Fluminense
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg lg:mt-6">
            Produtos, tintas e toners, e manutenção de notebooks, computadores e impressoras. Há 30 anos atendendo de perto.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 lg:mt-9">
            <Link href="/produtos" className="button button--lg button--danger">
              Ver produtos em estoque
            </Link>
            <Link href="/assistencia-tecnica" className="button button--lg button--vidro">
              Assistência técnica
            </Link>
          </div>
          {/* Celular e tablet: as 4 fotos numa fileira embaixo do texto. */}
          <div className="mt-7 grid max-w-md grid-cols-4 gap-2.5 lg:hidden" aria-hidden>
            {fotos.map((f, i) => (
              <Cartao key={f.src} src={f.src} tamanho={96} className={`aspect-square ${i % 2 ? "rotate-[3deg]" : "rotate-[-3deg]"}`} />
            ))}
          </div>
        </div>
        <div className="relative hidden h-[420px] lg:block" aria-hidden>
          {fotos.map((f, i) => (
            <Cartao key={f.src} src={f.src} atraso={300 + i * 110} className={`animate-sobe absolute size-48 ${f.pos}`} />
          ))}
        </div>
      </div>
    </div>
  );
}

function Painel({
  cor,
  selo,
  titulo,
  texto,
  itens,
  fotos,
  acao,
}: {
  cor: string;
  selo: string;
  titulo: string;
  texto: string;
  itens: string[];
  fotos: { src: string; alt: string; className: string }[];
  acao: { href?: string; texto: string; zap?: string };
}) {
  return (
    <article className={`relative flex min-h-0 overflow-hidden rounded-3xl shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/10 ${cor}`}>
      <div className="relative z-10 flex w-[58%] flex-col justify-center p-4 sm:w-[55%] sm:p-7 lg:p-8">
        <span className="w-fit rounded-full bg-amarelo px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-marinho sm:text-xs">
          {selo}
        </span>
        <h2 className="mt-2 text-[22px] font-extrabold leading-[1.05] sm:mt-3 sm:text-[34px] lg:text-[40px]">{titulo}</h2>
        <p className="mt-1.5 text-[13px] leading-snug text-white/85 sm:mt-3 sm:text-base">{texto}</p>
        <ul className="mt-4 hidden flex-wrap gap-1.5 lg:flex">
          {itens.map((i) => (
            <li key={i} className="rounded-full bg-white/12 px-3 py-1 text-sm font-semibold ring-1 ring-white/20">
              {i}
            </li>
          ))}
        </ul>
        <a
          {...(acao.zap ? escolherLoja(acao.zap) : { href: acao.href })}
          className="button button--sm button--claro mt-3 w-fit sm:mt-4 lg:mt-6"
        >
          {acao.zap ? <IconeWhatsApp className="size-4" /> : null}
          {acao.texto}
        </a>
      </div>
      <div className="absolute inset-y-0 right-0 w-[48%]" aria-hidden>
        {fotos.map((f) => (
          <Cartao key={f.src} src={f.src} tamanho={176} className={`absolute ${f.className}`} />
        ))}
      </div>
    </article>
  );
}

function SlideManutencao() {
  return (
    <div className={`bg-marinho-escuro text-white ${SLIDE}`}>
      <div className={`${MIOLO} grid grid-rows-2 gap-3 pt-4 sm:gap-4 sm:pt-6 lg:grid-cols-2 lg:grid-rows-1 lg:pt-8`}>
        <Painel
          cor="bg-[radial-gradient(28rem_20rem_at_100%_0%,rgb(255_198_26/0.35),transparent_60%),linear-gradient(135deg,#e02b20,#a8170f)]"
          selo="Manutenção"
          titulo="Impressoras"
          texto="Consertamos Epson tanque de tinta e impressoras laser monocromáticas."
          itens={["Epson EcoTank", "Laser mono", "Limpeza e revisão"]}
          fotos={[
            { src: "/banners/impressora-tanque.webp", alt: "Impressora Epson tanque de tinta", className: "right-[6%] top-[10%] size-28 rotate-[4deg] sm:size-36 lg:top-[14%] lg:size-48" },
            { src: "/banners/impressora-laser.webp", alt: "Impressora laser monocromática", className: "bottom-[8%] left-[2%] size-24 rotate-[-5deg] sm:size-28 lg:bottom-[12%] lg:size-40" },
          ]}
          acao={{
            texto: "Pedir orçamento",
            zap: "Olá! Preciso de manutenção na minha impressora.",
          }}
        />
        <Painel
          cor="bg-[radial-gradient(28rem_20rem_at_100%_0%,rgb(46_163_242/0.45),transparent_60%),linear-gradient(135deg,#0c4da2,#0a2a5c)]"
          selo="Manutenção"
          titulo="Computadores, notebooks e nobreaks"
          texto="Diagnóstico, reparo e limpeza com a equipe da loja."
          itens={["Computador", "Notebook", "Nobreak"]}
          fotos={[
            { src: "/banners/notebook.webp", alt: "Notebook", className: "right-[4%] top-[6%] size-28 rotate-[5deg] sm:size-32 lg:size-44" },
            { src: "/banners/gabinete.webp", alt: "Computador", className: "bottom-[6%] left-[6%] size-20 rotate-[-6deg] sm:size-24 lg:bottom-[10%] lg:size-36" },
            { src: "/banners/nobreak.webp", alt: "Nobreak", className: "bottom-[4%] right-[8%] size-20 rotate-[3deg] sm:size-24 lg:bottom-[8%] lg:size-32" },
          ]}
          acao={{ href: "/assistencia-tecnica", texto: "Ver assistência" }}
        />
      </div>
    </div>
  );
}

function SlideEntrega() {
  const passos = [
    { icone: IconeTelefone, titulo: "Ligou", texto: "Chama no WhatsApp ou liga para a loja" },
    { icone: IconeCaixa, titulo: "Pediu", texto: "A gente separa e confere o seu pedido" },
    { icone: IconeCaminhao, titulo: "Chegou", texto: "Entrega rápida em VR, Barra Mansa, Pinheiral e Arrozal" },
  ];
  const cores = ["text-vermelho", "text-amarelo", "text-azul-claro"];
  return (
    <div className={`fundo-marca text-white ${SLIDE}`}>
      <div className={`${MIOLO} grid content-center items-center gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-12`}>
        <div>
          <span className="faixa-curta" />
          <h2 className="mt-5 text-[40px] font-extrabold leading-[1.02] sm:text-6xl lg:text-[64px]">
            {["Ligou,", "pediu,", "chegou."].map((p, i) => (
              <span key={p} className={`${cores[i]} mr-3 inline-block`}>
                {p}
              </span>
            ))}
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">
            Pediu, a Info In Time leva. Sem sair de casa e sem complicação.
          </p>
          <ol className="mt-6 grid max-w-xl gap-2.5 sm:grid-cols-3 sm:gap-3">
            {passos.map((p, i) => (
              <li key={p.titulo} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/15 sm:flex-col sm:items-start sm:p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-azul">
                  <p.icone className="size-5" />
                </span>
                <span>
                  <span className={`block font-extrabold ${cores[i]}`}>
                    {i + 1}. {p.titulo}
                  </span>
                  <span className="block text-sm leading-snug text-white/75">{p.texto}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              {...escolherLoja("Olá! Quero fazer um pedido para entrega.")}
              className="button button--lg button--zap"
            >
              <IconeWhatsApp /> Pedir pelo WhatsApp
            </a>
          </div>
        </div>

        <div className="relative hidden h-[420px] lg:block" aria-hidden>
          <div className="absolute left-1/2 top-1/2 size-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.06] ring-1 ring-white/15" />
          <div className="absolute left-1/2 top-1/2 size-[210px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/[0.08]" />
          <div className="absolute left-1/2 top-1/2 flex size-36 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-amarelo text-marinho shadow-[0_24px_50px_-18px_rgb(0_0_0/0.6)]">
            <IconeCaminhao className="size-20" />
          </div>
          <div className="absolute left-[8%] top-1/2 flex -translate-y-1/2 flex-col gap-3">
            <span className="h-1.5 w-24 rounded-full bg-vermelho" />
            <span className="ml-6 h-1.5 w-16 rounded-full bg-amarelo" />
            <span className="ml-2 h-1.5 w-20 rounded-full bg-azul-claro" />
          </div>
          <Cartao src="/banners/ssd.webp" tamanho={144} className="absolute right-[6%] top-[4%] size-36 rotate-[6deg]" />
          <Cartao src="/banners/roteador.webp" tamanho={144} className="absolute bottom-[2%] right-[14%] size-36 rotate-[-5deg]" />
          <Cartao src="/banners/impressora-tanque.webp" tamanho={144} className="absolute left-[10%] top-[2%] size-32 rotate-[-6deg]" />
        </div>
      </div>
    </div>
  );
}

// Natal: um banner para cada SSD MasterDrive Plus (120, 240 e 480GB). O destaque e o
// preco e a garantia de 3 anos; o Natal aparece so no selo e na neve parada do fundo.
// O banner inteiro leva para a pagina do produto. Fotos enviadas pela loja.
// O preco vem do catalogo (o mesmo da pagina do produto), entao nunca fica desatualizado.
// SSD que saiu do estoque some do carrossel, porque a pagina dele tambem sai do ar.
export const SSDS = [
  { codigo: "15474", gb: "120", frase: "Seu computador ligando em segundos.", foto: "/banners/ssd-plus-120gb.webp" },
  { codigo: "15392", gb: "240", frase: "Velocidade com espaço para o sistema e os programas.", foto: "/banners/ssd-plus-240gb.webp" },
  { codigo: "15477", gb: "480", frase: "Espaço de sobra para jogos, fotos e arquivos.", foto: "/banners/ssd-plus-480gb.webp" },
];

// Neve parada e bem apagada: alguns pontos brancos espalhados, sem animacao.
const NEVE = [
  "left-[4%] top-[12%] size-1.5", "left-[13%] top-[78%] size-1", "left-[27%] top-[6%] size-1", "left-[39%] top-[88%] size-1.5",
  "left-[48%] top-[16%] size-1", "left-[57%] top-[70%] size-1", "left-[66%] top-[8%] size-1.5", "left-[76%] top-[84%] size-1",
  "left-[88%] top-[14%] size-1", "left-[95%] top-[58%] size-1.5",
];

function SlideSsd({ ssd, preco }: { ssd: (typeof SSDS)[number]; preco: number }) {
  const nome = `SSD MasterDrive Plus ${ssd.gb}GB`;
  const [reais, centavos] = preco.toFixed(2).split(".");
  return (
    <Link
      href={`/produtos/${ssd.codigo}`}
      data-metrica={`banner:SSD ${ssd.gb}GB`}
      aria-label={`${nome} por ${formatarPreco(preco)}, 3 anos de garantia. Ver o produto`}
      className={`fundo-marca block text-white ${SLIDE}`}>
      <div className="absolute inset-0 bg-[radial-gradient(34rem_24rem_at_78%_45%,rgb(224_43_32/0.38),transparent_65%)]" aria-hidden>
        {NEVE.map((n) => (
          <span key={n} className={`absolute rounded-full bg-white/35 ${n}`} />
        ))}
      </div>
      <div className={`${MIOLO} relative grid grid-cols-[1.2fr_1fr] content-center items-center gap-x-4 gap-y-4 lg:grid-cols-[1.1fr_1fr] lg:gap-x-12 lg:gap-y-6`}>
        <div className="col-span-2 lg:col-span-1">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.18em] ring-1 ring-white/20 sm:text-sm">
            <svg viewBox="0 0 24 24" className="size-3.5 fill-amarelo" aria-hidden>
              <path d="m12 2 2.6 6.6 7 .5-5.4 4.5 1.7 6.9L12 16.8l-5.9 3.7 1.7-6.9L2.4 9.1l7-.5L12 2Z" />
            </svg>
            Natal Info In Time
          </span>
          <h2 className="mt-3 font-extrabold lg:mt-4">
            <span className="block text-base uppercase tracking-wider text-white/75 sm:text-xl">{nome}</span>
            <span className="mt-1 block text-[84px] leading-[0.9] text-amarelo sm:text-[92px] lg:text-[132px]">
              <span className="mr-[0.15em] text-[0.3em]">R$</span>
              {Number(reais).toLocaleString("pt-BR")}
              <span className="text-[0.3em]">,{centavos}</span>
            </span>
          </h2>
          <p className="mt-3 max-w-md text-base leading-snug text-white/85 sm:text-xl lg:mt-4">{ssd.frase}</p>
        </div>

        <div className="lg:col-start-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <p className="flex w-fit items-center gap-2.5 rounded-2xl bg-white px-3 py-2 text-marinho shadow-[0_18px_40px_-18px_rgb(0_0_0/0.7)] sm:gap-3 sm:px-4 sm:py-2.5">
              <span className="text-4xl font-extrabold leading-none text-vermelho sm:text-5xl">3</span>
              <span className="text-xs font-extrabold uppercase leading-tight sm:text-base">
                anos de
                <br />
                garantia
              </span>
            </p>
            <ul className="flex flex-wrap gap-1.5 text-xs font-semibold sm:text-sm">
              {["SATA 3.0", "Até 400 MB/s"].map((i) => (
                <li key={i} className="rounded-full bg-white/12 px-3 py-1 ring-1 ring-white/20">
                  {i}
                </li>
              ))}
            </ul>
          </div>
          <span className="button button--lg button--danger mt-4 lg:mt-6">Ver o SSD de {ssd.gb}GB</span>
        </div>

        <div className="relative flex justify-center lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-hidden>
          <div className="animate-sobe relative rotate-[4deg] rounded-2xl bg-white p-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)] sm:rounded-3xl sm:p-4">
            <Image src={ssd.foto} alt="" width={630} height={840} sizes="(min-width: 1024px) 290px, 160px" className="h-44 w-auto object-contain sm:h-52 lg:h-[380px]" />
          </div>
        </div>
      </div>
    </Link>
  );
}

// Monte seu PC gamer: so a frase e as duas fotos que a loja enviou (placa de video RX 580
// e gabinete Hayom com fans). O brilho colorido do fundo usa as tres cores da faixa da
// marca, lembrando o RGB do gabinete. O banner inteiro leva para o montador (/monte-seu-pc).
export const LINK_PC_GAMER = "/monte-seu-pc";

function SlidePcGamer() {
  return (
    <Link
      href={LINK_PC_GAMER}
      data-metrica="banner:Monte seu PC gamer"
      aria-label="Monte seu PC gamer"
      className={`group/pc fundo-marca block text-white ${SLIDE}`}>
      <div className="absolute inset-0" aria-hidden>
        <div className="absolute inset-0 bg-[radial-gradient(26rem_20rem_at_70%_30%,rgb(224_43_32/0.45),transparent_65%),radial-gradient(24rem_20rem_at_92%_80%,rgb(46_163_242/0.45),transparent_65%),radial-gradient(18rem_14rem_at_58%_88%,rgb(255_198_26/0.22),transparent_65%)]" />
        <div className="absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgb(255_255_255)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255)_1px,transparent_1px)] [background-size:44px_44px] [mask-image:radial-gradient(ellipse_at_70%_45%,black,transparent_70%)]" />
      </div>
      <div className={`${MIOLO} relative grid content-center items-center gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-10`}>
        <div className="text-center lg:text-left">
          <span className="faixa-curta" />
          <h2 className="mt-4 font-extrabold uppercase leading-[0.92] tracking-tight lg:mt-6">
            <span className="block text-[44px] sm:text-7xl lg:text-[84px]">Monte seu</span>
            <span className="block whitespace-nowrap bg-[linear-gradient(90deg,var(--color-vermelho),var(--color-amarelo))] bg-clip-text pb-1 text-[64px] text-transparent sm:text-8xl lg:text-[108px]">
              PC Gamer
            </span>
          </h2>
          <span
            className="mt-6 hidden size-14 items-center justify-center rounded-full bg-vermelho shadow-[0_18px_40px_-14px_rgb(224_43_32/0.9)] transition-transform group-hover/pc:translate-x-1.5 lg:inline-flex"
            aria-hidden>
            <IconeSeta className="size-6" />
          </span>
        </div>

        <div className="relative mx-auto h-[230px] w-full max-w-[400px] sm:h-[270px] sm:max-w-[480px] lg:h-[400px] lg:max-w-none" aria-hidden>
          <div className="animate-sobe absolute right-[2%] top-0 w-[56%] rotate-[4deg] rounded-2xl bg-white p-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)] sm:rounded-3xl sm:p-3 lg:right-[4%] lg:w-[52%]">
            <Image src="/banners/pc-gamer-gabinete-hayom.webp" alt="" width={610} height={613} sizes="(min-width: 1024px) 300px, 220px" className="h-auto w-full" />
          </div>
          <div
            style={{ animationDelay: "180ms" }}
            className="animate-sobe absolute bottom-0 left-[2%] w-[58%] rotate-[-5deg] rounded-2xl bg-white p-2 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.85)] sm:rounded-3xl sm:p-3 lg:bottom-[2%] lg:w-[56%]">
            <Image src="/banners/pc-gamer-placa-rx580.webp" alt="" width={717} height={635} sizes="(min-width: 1024px) 320px, 230px" className="h-auto w-full" />
          </div>
        </div>
      </div>
    </Link>
  );
}

// Banner de imagem subido no /admin (desktop 1920x600, celular 1080x1080).
function SlideImagem({ b }: { b: Banner }) {
  const alt = b.titulo || "Promoção Info In Time";
  const comum = { alt, loading: "lazy" as const };
  const { props: desktop } = getImageProps({ ...comum, src: b.imagem_desktop, width: 1920, height: 600, sizes: "100vw" });
  const mobile = b.imagem_mobile
    ? getImageProps({ ...comum, src: b.imagem_mobile, width: 1080, height: 1080, sizes: "100vw" }).props
    : null;
  const img = (
    <picture>
      {mobile ? <source media="(max-width: 640px)" srcSet={mobile.srcSet} sizes="100vw" /> : null}
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img {...desktop} className="block size-full object-contain sm:object-cover" />
    </picture>
  );
  return (
    <div className={`fundo-marca ${SLIDE} pb-14`}>
      {b.link ? (
        <a href={b.link} data-metrica={`banner:${alt}`} className="block size-full">
          {img}
        </a>
      ) : (
        img
      )}
    </div>
  );
}

// precos: codigo -> preco atual no catalogo (so dos SSDS que estao a venda).
export function slidesDaHome(banners: Banner[], precos: Map<string, number>): Slide[] {
  return [
    ...SSDS.filter((ssd) => precos.has(ssd.codigo)).map((ssd) => ({
      id: `ssd-${ssd.gb}`,
      nome: `SSD MasterDrive Plus ${ssd.gb}GB com 3 anos de garantia`,
      conteudo: <SlideSsd ssd={ssd} preco={precos.get(ssd.codigo)!} />,
    })),
    { id: "pc-gamer", nome: "Monte seu PC gamer", conteudo: <SlidePcGamer /> },
    { id: "produtos", nome: "Produtos de informática", conteudo: <SlideProdutos /> },
    { id: "manutencao", nome: "Manutenção de impressoras, computadores, notebooks e nobreaks", conteudo: <SlideManutencao /> },
    { id: "entrega", nome: "Ligou, pediu, chegou", conteudo: <SlideEntrega /> },
    ...banners.map((b) => ({ id: `banner-${b.id}`, nome: b.titulo || "Promoção", conteudo: <SlideImagem b={b} /> })),
  ];
}
