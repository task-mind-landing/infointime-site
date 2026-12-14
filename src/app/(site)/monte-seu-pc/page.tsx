import type { Metadata } from "next";
import Montador from "@/components/montador/Montador";
import { catalogoCompleto } from "@/lib/site";
import { classificarCatalogo } from "@/lib/montador";
import { escolherLoja } from "@/lib/lojas";
import { IconeWhatsApp } from "@/components/Icones";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Monte seu PC Gamer",
  description:
    "Monte seu PC gamer peça por peça com o estoque da Info In Time: processador, placa-mãe, memória, SSD, placa de vídeo, fonte e gabinete, com a compatibilidade conferida.",
  alternates: { canonical: "/monte-seu-pc" },
};

export default async function MonteSeuPc() {
  const { itens, erro } = await catalogoCompleto();
  const pecas = classificarCatalogo(itens);

  return (
    <>
      <section className="fundo-marca relative overflow-hidden text-white">
        <div
          className="absolute inset-0 bg-[radial-gradient(26rem_18rem_at_80%_20%,rgb(224_43_32/0.35),transparent_65%),radial-gradient(22rem_16rem_at_100%_90%,rgb(46_163_242/0.35),transparent_65%)]"
          aria-hidden
        />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-7 sm:pb-10 sm:pt-9">
          <span className="faixa-curta" />
          <h1 className="mt-3 text-[34px] font-extrabold uppercase leading-[0.95] tracking-tight sm:text-5xl lg:text-6xl">
            Monte seu{" "}
            <span className="bg-[linear-gradient(90deg,var(--color-vermelho),var(--color-amarelo))] bg-clip-text text-transparent">PC Gamer</span>
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-white/80 sm:text-lg">
            Escolha peça por peça, só com o que tem no estoque da Info In Time. A gente confere a compatibilidade a cada passo e, no
            fim, você envia o PC pronto para a loja pelo WhatsApp.
          </p>
        </div>
      </section>

      <div className="pt-5 pb-16 sm:pt-7">
        {erro || !pecas.length ? (
          <div className="mx-auto max-w-xl px-4 py-10 text-center">
            <p className="text-2xl font-extrabold text-marinho">Não conseguimos carregar as peças agora</p>
            <p className="mt-2 text-suave">Tente de novo em instantes ou monte o seu PC direto com a equipe.</p>
            <a {...escolherLoja("Olá! Quero montar um PC gamer.")} className="button button--lg button--zap mt-6 inline-flex">
              <IconeWhatsApp /> Montar com um vendedor
            </a>
          </div>
        ) : (
          <Montador pecas={pecas} />
        )}
      </div>
    </>
  );
}
