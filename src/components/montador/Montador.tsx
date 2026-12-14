"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  EXTRAS,
  NOME_PARTE,
  NOME_SOCKET,
  PARTES_CPU,
  PASSOS,
  avisoPeca,
  itensDaMontagem,
  limparIncompativeis,
  mensagemMontagem,
  motivoIncompativel,
  nomeMinusculo,
  partesQueTenho,
  partesComALoja,
  pecaEscolhida,
  totalMontagem,
  type Montagem,
  type Parte,
  type Peca,
} from "@/lib/montador";
import { formatarPreco, nomeBonito } from "@/lib/formatar";
import { escolherLoja } from "@/lib/lojas";
import { linkPc } from "@/lib/links";
import PcVisual, { type EstadoParte } from "./PcVisual";
import {
  IconeCaixa,
  IconeCheck,
  IconeComputador,
  IconeFone,
  IconeMais,
  IconeMenos,
  IconeMouse,
  IconeSeta,
  IconeSetaEsq,
  IconeTeclado,
  IconeWhatsApp,
} from "../Icones";

// Tela do "Monte seu PC". Passo a passo: as 8 pecas da CPU (obrigatorias, com
// compatibilidade conferida), periféricos (opcionais, com "Pular" bem visivel) e o
// resumo, que envia a lista pronta para a loja escolhida pelo WhatsApp.
// A montagem fica salva no navegador (localStorage): voltou depois, continua de onde parou.

const CHAVE = "iit_montador";
const ULTIMO_CPU = PASSOS.findIndex((p) => p.id === "gabinete");
const I_EXTRAS = PASSOS.findIndex((p) => p.id === "extras");
const I_RESUMO = PASSOS.findIndex((p) => p.id === "resumo");

function specs(p: Peca): string[] {
  const s: string[] = [];
  const sock = (x?: string) => (x ? NOME_SOCKET[x] ?? x : "");
  if (p.parte === "cpu") {
    if (p.socket) s.push(`Encaixe ${sock(p.socket)}`);
    s.push(p.videoIntegrado ? "Vídeo integrado" : "Sem vídeo integrado");
    if (p.comCooler === false) s.push("Sem cooler");
  }
  if (p.parte === "placa") {
    if (p.sockets?.length) s.push(`Encaixe ${p.sockets.map(sock).join("/")}`);
    if (p.rams) s.push(p.rams.join("/"));
    if (p.m2) s.push("M.2");
  }
  if (p.parte === "memoria") {
    if (p.ram) s.push(p.ram);
    if (p.gb) s.push(`${p.gb}GB`);
  }
  if (p.parte === "armazenamento") s.push(p.nvme ? "NVMe M.2" : "SATA");
  if (p.parte === "video" && p.fonteMinima) s.push(`Fonte ${p.fonteMinima}W+`);
  if (p.parte === "fonte" && p.watts) s.push(`${p.watts}W`);
  if (p.parte === "gabinete") {
    if (p.rgb) s.push("RGB");
    if (p.fans) s.push("Com fans");
  }
  if (p.parte === "teclado" && p.kit) s.push("Kit");
  if (p.rgb && p.parte !== "gabinete") s.push("RGB");
  return s;
}

function Foto({ peca, tamanho = 160, className = "" }: { peca: Peca; tamanho?: number; className?: string }) {
  return peca.foto_url ? (
    <Image
      src={peca.foto_url}
      alt=""
      width={256}
      height={256}
      sizes={`${tamanho}px`}
      className={`size-full object-contain mix-blend-multiply ${className}`}
    />
  ) : (
    <IconeCaixa className="size-1/2 text-azul/20" />
  );
}

function CartaoPeca({
  peca,
  escolhido,
  motivo,
  aviso,
  onEscolher,
}: {
  peca: Peca;
  escolhido: boolean;
  motivo?: string | null;
  aviso?: string | null;
  onEscolher?: () => void;
}) {
  const nome = nomeBonito(peca.nome);
  const bloqueado = Boolean(motivo);
  return (
    <button
      type="button"
      onClick={onEscolher}
      disabled={bloqueado}
      aria-pressed={escolhido}
      data-metrica={bloqueado ? undefined : `montador:${NOME_PARTE[peca.parte]}:${nome}`}
      className={`group relative flex h-full flex-col overflow-hidden rounded-2xl bg-white text-left transition-all duration-200 ${
        escolhido
          ? "shadow-alta ring-[3px] ring-azul"
          : bloqueado
            ? "cursor-not-allowed opacity-60 ring-1 ring-linha"
            : "shadow-suave ring-1 ring-linha/80 hover:-translate-y-0.5 hover:shadow-alta hover:ring-azul/40"
      }`}
    >
      <span
        className={`absolute right-2.5 top-2.5 z-10 flex size-7 items-center justify-center rounded-full transition-all ${
          escolhido ? "scale-100 bg-azul text-white" : "scale-90 bg-white text-transparent ring-1 ring-linha"
        }`}
        aria-hidden
      >
        <IconeCheck className="size-4" />
      </span>
      <span className="flex aspect-[4/3] items-center justify-center bg-[radial-gradient(circle_at_50%_40%,#ffffff_0%,#eef3fa_100%)] p-3 sm:p-4">
        <Foto peca={peca} />
      </span>
      <span className="flex flex-1 flex-col px-3 pb-3 pt-2.5 sm:px-4">
        <span className="line-clamp-3 text-[14px] font-medium leading-snug text-texto sm:text-[15px]">{nome}</span>
        <span className="mt-2 flex flex-wrap gap-1">
          {specs(peca).map((s) => (
            <span key={s} className="rounded-md bg-fundo px-1.5 py-0.5 text-[11px] font-semibold text-azul">
              {s}
            </span>
          ))}
        </span>
        {motivo ? <span className="mt-2 text-xs font-semibold leading-snug text-vermelho">{motivo}</span> : null}
        {aviso ? <span className="mt-2 text-xs font-semibold leading-snug text-[#9a6b00]">{aviso}</span> : null}
        <span className="mt-auto pt-2.5 text-xl font-extrabold leading-none text-marinho estreito">{formatarPreco(peca.preco)}</span>
      </span>
    </button>
  );
}

function BotaoOpcao({ ativo, onClick, children, metrica }: { ativo: boolean; onClick: () => void; children: React.ReactNode; metrica: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      data-metrica={metrica}
      className={`flex min-h-12 items-center gap-2.5 rounded-2xl px-4 py-2.5 text-left text-[15px] font-semibold transition-colors ${
        ativo ? "bg-azul text-white shadow-suave" : "bg-white text-texto ring-1 ring-linha hover:ring-azul/50"
      }`}
    >
      <span
        className={`flex size-5 shrink-0 items-center justify-center rounded-full ${ativo ? "bg-white text-azul" : "ring-1 ring-linha"}`}
        aria-hidden
      >
        {ativo ? <IconeCheck className="size-3.5" /> : null}
      </span>
      {children}
    </button>
  );
}

export default function Montador({ pecas }: { pecas: Peca[] }) {
  const porCodigo = useMemo(() => new Map(pecas.map((p) => [p.codigo, p])), [pecas]);
  const [m, setM] = useState<Montagem>({});
  const [passo, setPasso] = useState(0);
  const [aba, setAba] = useState<Parte | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [pronto, setPronto] = useState(false);
  const topo = useRef<HTMLDivElement>(null);
  const desenho = useRef<HTMLElement>(null);
  const avancar = useRef<number | null>(null);

  // Carrega a montagem salva, sem pecas que sairam do estoque.
  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) || "null");
      if (salvo && typeof salvo === "object") {
        const limpa: Montagem = {};
        for (const [parte, e] of Object.entries(salvo.m ?? {}) as [Parte, Montagem[Parte]][]) {
          if (e === "loja" || e === "sem" || e === "tenho") limpa[parte] = e;
          else if (e && typeof e === "object" && porCodigo.get(e.codigo)?.parte === parte)
            limpa[parte] = { codigo: e.codigo, qtd: Math.max(1, Math.min(4, Number(e.qtd) || 1)) };
        }
        setM(limparIncompativeis(limpa, porCodigo).montagem);
        if (Number.isInteger(salvo.passo) && salvo.passo >= 0 && salvo.passo < PASSOS.length) setPasso(salvo.passo);
      }
    } catch {
      // localStorage indisponivel ou corrompido: comeca do zero.
    }
    setPronto(true);
  }, [porCodigo]);

  useEffect(() => {
    if (!pronto) return;
    try {
      localStorage.setItem(CHAVE, JSON.stringify({ m, passo }));
    } catch {
      // aba anonima: a montagem vale so nesta visita
    }
  }, [m, passo, pronto]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 5000);
    return () => clearTimeout(t);
  }, [aviso]);

  useEffect(() => () => {
    if (avancar.current) clearTimeout(avancar.current);
  }, []);

  const irPara = useCallback((i: number, rolar = true) => {
    if (avancar.current) clearTimeout(avancar.current);
    setPasso(Math.max(0, Math.min(PASSOS.length - 1, i)));
    if (rolar) requestAnimationFrame(() => topo.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);

  const atual = PASSOS[passo];
  const parteAtual = atual.id === "extras" || atual.id === "resumo" ? null : (atual.id as Parte);

  const extrasDisponiveis = useMemo(() => EXTRAS.filter((e) => pecas.some((p) => p.parte === e.id)), [pecas]);
  const abaAtual = aba && extrasDisponiveis.some((e) => e.id === aba) ? aba : extrasDisponiveis[0]?.id ?? null;
  const parteLista = parteAtual ?? (atual.id === "extras" ? abaAtual : null);

  function mudar(parte: Parte, valor: Montagem[Parte], seguir: boolean) {
    const anterior = m;
    const nova: Montagem = { ...anterior, [parte]: valor };
    if (valor === undefined) delete nova[parte];
    const { montagem, tiradas } = limparIncompativeis(nova, porCodigo);
    // Trocou o processador e agora ele tem video/cooler: "sem" deixa de fazer sentido? Mantem.
    setM(montagem);
    if (tiradas.length)
      setAviso(`${tiradas.map((t) => NOME_PARTE[t]).join(" e ")} ${tiradas.length > 1 ? "saíram" : "saiu"} da montagem: não ${tiradas.length > 1 ? "servem" : "serve"} com a nova escolha. Escolha de novo.`);
    if (seguir && PARTES_CPU.includes(parte)) {
      if (avancar.current) clearTimeout(avancar.current);
      avancar.current = window.setTimeout(() => irPara(passo + 1), 550);
    }
  }

  function escolher(p: Peca) {
    const e = m[p.parte];
    const ja = e && typeof e === "object" && e.codigo === p.codigo;
    if (ja) return mudar(p.parte, undefined, false);
    // Memoria: nao avanca sozinho, o cliente ainda escolhe a quantidade.
    const qtd = p.parte === "memoria" && e && typeof e === "object" ? e.qtd : 1;
    mudar(p.parte, { codigo: p.codigo, qtd }, p.parte !== "memoria");
  }

  // Estado de cada parte para o desenho.
  const estados = useMemo(() => {
    const r: Partial<Record<Parte, EstadoParte>> = {};
    for (const parte of PARTES_CPU) {
      const e = m[parte];
      r[parte] = {
        peca: pecaEscolhida(m, parte, porCodigo),
        qtd: e && typeof e === "object" ? e.qtd : 0,
        loja: e === "loja",
        sem: e === "sem",
        tenho: e === "tenho",
      };
    }
    return r;
  }, [m, porCodigo]);

  const itens = itensDaMontagem(m, porCodigo);
  const total = totalMontagem(m, porCodigo);
  const cpu = pecaEscolhida(m, "cpu", porCodigo);
  const feitas = PARTES_CPU.filter((p) => m[p] !== undefined).length;

  // Lista do passo atual: o que serve e o que nao serve (com o motivo).
  const lista = parteLista ? pecas.filter((p) => p.parte === parteLista) : [];
  const semEsta: Montagem = parteLista ? { ...m, [parteLista]: undefined } : m;
  const servem = lista.filter((p) => !motivoIncompativel(p, semEsta, porCodigo));
  const naoServem = lista.filter((p) => motivoIncompativel(p, semEsta, porCodigo));
  const escolhaAtual = parteLista ? m[parteLista] : undefined;

  function passoFeito(i: number) {
    const id = PASSOS[i].id;
    if (id === "resumo") return false;
    if (id === "extras") return EXTRAS.some((e) => m[e.id]);
    return m[id as Parte] !== undefined;
  }

  const proximo = PASSOS[passo + 1];
  const linhas = itens.map((i) => ({ codigo: i.peca.codigo, qtd: i.qtd }));
  const loja = partesComALoja(m, porCodigo);
  const tenho = partesQueTenho(m);
  const mensagem = mensagemMontagem(m, porCodigo, linkPc(linhas, loja, tenho));
  // Passo da CPU sem nenhuma opcao que sirva: o cartao de "nao temos" traz as escolhas.
  const semOpcao = Boolean(parteAtual) && servem.length === 0;
  const temCpu = itens.some((i) => PARTES_CPU.includes(i.parte));

  return (
    <div className="mx-auto max-w-7xl px-4">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)] lg:gap-8">
        {/* Desenho do PC + total */}
        <aside ref={desenho} className="scroll-mt-[140px] lg:sticky lg:top-[156px] lg:self-start">
          <div className="fundo-marca relative overflow-hidden rounded-3xl p-4 text-white shadow-alta ring-1 ring-white/10 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/70">Seu PC</p>
              <p className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold ring-1 ring-white/15">
                {feitas} de {PARTES_CPU.length} peças
              </p>
            </div>
            <div className="mx-auto mt-2 aspect-[360/400] w-full max-w-[250px] sm:max-w-[300px] lg:max-w-none">
              <PcVisual partes={estados} atual={atual.id} onIr={(p) => irPara(PASSOS.findIndex((x) => x.id === p))} />
            </div>
            {/* Periféricos escolhidos */}
            <div className="mt-3 flex items-center justify-center gap-2" aria-label="Periféricos">
              {(
                [
                  ["monitor", IconeComputador],
                  ["teclado", IconeTeclado],
                  ["mouse", IconeMouse],
                  ["audio", IconeFone],
                ] as const
              ).map(([parte, Icone]) => (
                <span
                  key={parte}
                  title={NOME_PARTE[parte]}
                  className={`flex size-9 items-center justify-center rounded-xl transition-all ${
                    m[parte] ? "bg-amarelo text-marinho" : "bg-white/[0.06] text-white/35 ring-1 ring-white/10"
                  }`}
                >
                  <Icone className="size-5" />
                </span>
              ))}
            </div>
            <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-3">
              <span className="text-sm text-white/70">
                Total estimado
                <span className="block text-xs text-white/50">
                  {itens.length} {itens.length === 1 ? "item" : "itens"}
                </span>
              </span>
              <span aria-live="polite" className="text-3xl font-extrabold text-amarelo estreito">
                {formatarPreco(total)}
              </span>
            </div>
          </div>
        </aside>

        {/* Passos */}
        <div ref={topo} className="min-w-0 scroll-mt-[150px] sm:scroll-mt-[170px]">
          <nav aria-label="Passos da montagem" className="-mx-4 lg:mx-0">
            <ol className="scroll-x flex gap-1.5 overflow-x-auto px-4 pb-1 lg:flex-wrap lg:px-0">
              {PASSOS.map((p, i) => {
                const feito = passoFeito(i);
                const ativo = i === passo;
                const opcional = p.id === "extras";
                return (
                  <li key={p.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => irPara(i, false)}
                      aria-current={ativo ? "step" : undefined}
                      className={`flex h-10 items-center gap-2 rounded-full pl-1.5 pr-3.5 text-sm font-semibold transition-colors ${
                        ativo
                          ? "bg-marinho text-white shadow-suave"
                          : feito
                            ? "bg-azul/10 text-azul hover:bg-azul/15"
                            : "bg-white text-suave ring-1 ring-linha hover:text-azul"
                      }`}
                    >
                      <span
                        className={`flex size-7 items-center justify-center rounded-full text-xs font-extrabold ${
                          ativo ? "bg-amarelo text-marinho" : feito ? "bg-azul text-white" : "bg-fundo text-suave"
                        }`}
                      >
                        {feito && !ativo ? <IconeCheck className="size-3.5" /> : i + 1}
                      </span>
                      {p.curto}
                      {opcional ? <span className="text-[11px] font-medium opacity-70">(opcional)</span> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          {aviso ? (
            <p role="status" className="mt-3 rounded-2xl bg-amarelo/20 px-4 py-3 text-sm font-semibold text-marinho ring-1 ring-amarelo">
              {aviso}
            </p>
          ) : null}

          <section key={atual.id} className="animate-sobe mt-4" aria-labelledby="titulo-passo">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-azul">
                  {atual.id === "resumo" ? "Último passo" : atual.id === "extras" ? "Opcional" : `Passo ${passo + 1} de ${ULTIMO_CPU + 1}`}
                </p>
                <h2 id="titulo-passo" className="mt-0.5 text-[28px] font-extrabold leading-tight text-marinho sm:text-4xl">
                  {atual.id === "resumo" ? "Seu PC está pronto" : atual.titulo}
                </h2>
                {atual.texto ? <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-suave">{atual.texto}</p> : null}
              </div>
              {atual.id === "extras" ? (
                <button
                  type="button"
                  onClick={() => irPara(I_RESUMO)}
                  data-metrica="montador:pular-perifericos"
                  className="button button--lg shrink-0 bg-marinho text-white hover:bg-azul"
                >
                  Pular periféricos <IconeSeta className="size-4" />
                </button>
              ) : null}
            </div>

            {/* Avisos e opcoes do passo */}
            {parteAtual && !semOpcao ? (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                {parteAtual === "video" && cpu?.videoIntegrado ? (
                  <BotaoOpcao ativo={m.video === "sem"} onClick={() => mudar("video", m.video === "sem" ? undefined : "sem", m.video !== "sem")} metrica="montador:video-integrado">
                    Usar o vídeo do processador (sem placa de vídeo)
                  </BotaoOpcao>
                ) : null}
                {parteAtual === "cooler" && cpu?.comCooler ? (
                  <BotaoOpcao ativo={m.cooler === "sem"} onClick={() => mudar("cooler", m.cooler === "sem" ? undefined : "sem", m.cooler !== "sem")} metrica="montador:cooler-box">
                    Usar o cooler que vem com o processador
                  </BotaoOpcao>
                ) : null}
                <BotaoOpcao
                  ativo={escolhaAtual === "loja"}
                  onClick={() => mudar(parteAtual, escolhaAtual === "loja" ? undefined : "loja", escolhaAtual !== "loja")}
                  metrica={`montador:loja-indica:${NOME_PARTE[parteAtual]}`}
                >
                  Não sei escolher, quero que a loja indique
                </BotaoOpcao>
                <BotaoOpcao
                  ativo={escolhaAtual === "tenho"}
                  onClick={() => mudar(parteAtual, escolhaAtual === "tenho" ? undefined : "tenho", escolhaAtual !== "tenho")}
                  metrica={`montador:ja-tenho:${NOME_PARTE[parteAtual]}`}
                >
                  Já tenho {parteAtual === "memoria" ? "memória" : "essa peça"}
                </BotaoOpcao>
              </div>
            ) : null}
            {parteAtual === "video" && cpu && cpu.videoIntegrado === false ? (
              <p className="mt-3 text-sm text-suave">
                <b className="text-texto">{nomeBonito(cpu.nome)}</b> não tem vídeo integrado: a placa de vídeo é obrigatória.
              </p>
            ) : null}
            {parteAtual === "cooler" && cpu && cpu.comCooler === false ? (
              <p className="mt-3 text-sm text-suave">
                <b className="text-texto">{nomeBonito(cpu.nome)}</b> vem sem cooler na caixa: escolha um aqui.
              </p>
            ) : null}

            {/* Abas dos periféricos */}
            {atual.id === "extras" ? (
              <div className="scroll-x -mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:px-0" role="tablist" aria-label="Periféricos">
                {extrasDisponiveis.map((e) => {
                  const ativo = e.id === abaAtual;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      role="tab"
                      aria-selected={ativo}
                      onClick={() => setAba(e.id)}
                      className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-colors ${
                        ativo ? "bg-azul text-white" : "bg-white text-texto ring-1 ring-linha hover:text-azul"
                      }`}
                    >
                      {m[e.id] ? <IconeCheck className="size-3.5" /> : null}
                      {e.titulo}
                    </button>
                  );
                })}
              </div>
            ) : null}

            {/* Lista do estoque */}
            {parteLista ? (
              <>
                {servem.length ? (
                  <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                    {servem.map((p) => (
                      <li key={p.codigo}>
                        <CartaoPeca
                          peca={p}
                          escolhido={typeof escolhaAtual === "object" && escolhaAtual?.codigo === p.codigo}
                          aviso={avisoPeca(p, m, porCodigo)}
                          onEscolher={() => escolher(p)}
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <SemEstoque
                    parte={parteLista}
                    naCpu={Boolean(parteAtual)}
                    algumaNoSite={lista.length > 0}
                    escolha={escolhaAtual}
                    onLoja={() => parteAtual && mudar(parteAtual, escolhaAtual === "loja" ? undefined : "loja", escolhaAtual !== "loja")}
                    onTenho={() => parteAtual && mudar(parteAtual, escolhaAtual === "tenho" ? undefined : "tenho", escolhaAtual !== "tenho")}
                  />
                )}

                {parteLista === "memoria" && typeof m.memoria === "object" ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-suave ring-1 ring-linha">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-texto">Quantas memórias?</p>
                      <p className="text-sm text-suave">Duas iguais trabalham juntas (dual channel) e o PC fica mais rápido.</p>
                    </div>
                    <div role="group" aria-label="Quantidade de memórias" className="flex h-11 items-center rounded-full ring-1 ring-linha">
                      <button
                        type="button"
                        onClick={() => mudar("memoria", { ...(m.memoria as { codigo: string; qtd: number }), qtd: Math.max(1, (m.memoria as { qtd: number }).qtd - 1) }, false)}
                        aria-label="Menos uma memória"
                        className="flex size-11 items-center justify-center rounded-full text-azul hover:bg-fundo"
                      >
                        <IconeMenos />
                      </button>
                      <span aria-live="polite" className="w-8 text-center text-lg font-extrabold text-texto">
                        {(m.memoria as { qtd: number }).qtd}
                      </span>
                      <button
                        type="button"
                        onClick={() => mudar("memoria", { ...(m.memoria as { codigo: string; qtd: number }), qtd: Math.min(4, (m.memoria as { qtd: number }).qtd + 1) }, false)}
                        aria-label="Mais uma memória"
                        className="flex size-11 items-center justify-center rounded-full text-azul hover:bg-fundo"
                      >
                        <IconeMais />
                      </button>
                    </div>
                  </div>
                ) : null}

                {naoServem.length ? (
                  <details className="group/nao mt-5 rounded-2xl bg-white/60 ring-1 ring-linha">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-suave">
                      {naoServem.length} {naoServem.length === 1 ? "opção não serve" : "opções não servem"} nesta montagem
                      <IconeSeta className="size-4 transition-transform group-open/nao:rotate-90" />
                    </summary>
                    <ul className="grid grid-cols-2 gap-3 px-3 pb-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                      {naoServem.map((p) => (
                        <li key={p.codigo}>
                          <CartaoPeca peca={p} escolhido={false} motivo={motivoIncompativel(p, semEsta, porCodigo)} />
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </>
            ) : null}

            {atual.id === "resumo" ? (
              <Resumo m={m} porCodigo={porCodigo} total={total} loja={loja} tenho={tenho} mensagem={mensagem} temCpu={temCpu} irPara={irPara} onRecomecar={() => {
                if (confirm("Apagar a montagem e começar de novo?")) {
                  setM({});
                  irPara(0);
                }
              }} />
            ) : null}
          </section>

          {/* Barra de navegacao (no resumo, so no celular/tablet: no desktop o cartao do total fica fixo ao lado) */}
          {atual.id !== "resumo" || temCpu ? (
            <div className={`${atual.id === "resumo" ? "xl:hidden " : ""}sticky bottom-0 z-20 -mx-4 mt-6 border-t border-linha bg-white/95 px-4 py-3 backdrop-blur-md sm:mx-0 sm:rounded-2xl sm:border sm:shadow-alta`}>
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => irPara(passo - 1)}
                  disabled={passo === 0}
                  aria-label="Passo anterior"
                  className="flex size-12 shrink-0 items-center justify-center rounded-full text-azul ring-1 ring-linha transition-colors hover:bg-fundo disabled:opacity-30"
                >
                  <IconeSetaEsq />
                </button>
                {/* Celular: o desenho grande fica la em cima; a miniatura mostra a peca encaixando. */}
                <button
                  type="button"
                  onClick={() => desenho.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  aria-label={`Ver o PC montado: ${feitas} de ${PARTES_CPU.length} peças`}
                  className="fundo-marca relative h-14 w-12 shrink-0 overflow-hidden rounded-xl p-1 ring-1 ring-marinho/20 lg:hidden"
                >
                  <PcVisual partes={estados} atual={atual.id} mini />
                  <span className="absolute -right-0.5 -top-0.5 rounded-bl-lg rounded-tr-xl bg-amarelo px-1 text-[10px] font-extrabold leading-4 text-marinho">
                    {feitas}/{PARTES_CPU.length}
                  </span>
                </button>
                <div className="min-w-0 flex-1 leading-tight">
                  <span className="block text-xs text-suave">Total estimado</span>
                  <span className="block text-lg font-extrabold text-marinho estreito min-[375px]:text-xl sm:text-2xl">{formatarPreco(total)}</span>
                </div>
                {atual.id === "resumo" ? (
                  <a
                    {...escolherLoja(mensagem)}
                    data-metrica="montador:finalizar"
                    className="button button--lg button--zap h-12 shrink-0 px-4"
                  >
                    <IconeWhatsApp className="size-5" /> Finalizar
                  </a>
                ) : atual.id === "extras" ? (
                  <button
                    type="button"
                    onClick={() => irPara(I_RESUMO)}
                    data-metrica="montador:ver-resumo"
                    className="button button--lg button--danger h-12 shrink-0 px-5"
                  >
                    {EXTRAS.some((e) => m[e.id]) ? "Ver resumo" : "Pular"} <IconeSeta className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => irPara(passo + 1)}
                    className={`button button--lg h-12 shrink-0 px-5 ${
                      parteAtual && m[parteAtual] !== undefined ? "button--danger" : "bg-marinho text-white hover:bg-azul"
                    }`}
                  >
                    <span className="max-sm:hidden">Próximo:</span> {proximo?.curto}
                    <IconeSeta className="size-4" />
                  </button>
                )}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

// Cartao de quando o estoque do site nao tem nenhuma opcao que sirva nesta montagem
// (ex.: memoria DDR4 de desktop). O cliente nao fica travado: pede para um atendente
// indicar (a loja confere o estoque das lojas, sugere e ve encomenda) ou diz que ja tem.
function SemEstoque({
  parte,
  naCpu,
  algumaNoSite,
  escolha,
  onLoja,
  onTenho,
}: {
  parte: Parte;
  naCpu: boolean;
  algumaNoSite: boolean;
  escolha: Montagem[Parte];
  onLoja: () => void;
  onTenho: () => void;
}) {
  const nome = nomeMinusculo(parte);
  if (!naCpu) {
    return (
      <div className="mt-4 rounded-2xl bg-white p-6 text-center shadow-suave ring-1 ring-linha">
        <p className="text-lg font-bold text-marinho">Sem {nome} no site agora</p>
        <p className="mt-1 text-[15px] text-suave">Escolha outra categoria ou siga para o resumo.</p>
      </div>
    );
  }
  return (
    <div className="mt-4 overflow-hidden rounded-3xl bg-white shadow-alta ring-1 ring-linha">
      <div className="faixa-logo" />
      <div className="p-5 sm:p-7">
        <div className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-amarelo/25 text-2xl font-extrabold text-marinho" aria-hidden>
            ?
          </span>
          <div className="min-w-0">
            <h3 className="text-xl font-extrabold leading-tight text-marinho sm:text-2xl">
              {algumaNoSite ? `Ainda não temos ${nome} que sirva nesta montagem` : `Ainda não temos ${nome} no site`}
            </h3>
            <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-suave">
              Sem problema, dá para continuar montando. Marque abaixo e siga em frente: depois que você enviar o pedido, um
              atendente confere o estoque das lojas, sugere a melhor opção para o seu PC e vê se dá para encomendar.
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onLoja}
            aria-pressed={escolha === "loja"}
            data-metrica={`montador:sem-estoque:atendente:${NOME_PARTE[parte]}`}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-bold transition-colors ${
              escolha === "loja" ? "bg-azul text-white" : "bg-amarelo text-marinho hover:brightness-95"
            }`}
          >
            {escolha === "loja" ? <IconeCheck className="size-4" /> : null}
            Quero que um atendente indique
          </button>
          <button
            type="button"
            onClick={onTenho}
            aria-pressed={escolha === "tenho"}
            data-metrica={`montador:sem-estoque:ja-tenho:${NOME_PARTE[parte]}`}
            className={`flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 py-3 text-[15px] font-bold transition-colors ${
              escolha === "tenho" ? "bg-azul text-white" : "bg-white text-texto ring-1 ring-linha hover:ring-azul/50"
            }`}
          >
            {escolha === "tenho" ? <IconeCheck className="size-4" /> : null}
            Já tenho {parte === "memoria" ? "memória" : "essa peça"}
          </button>
        </div>
        {escolha === "loja" ? (
          <p role="status" className="mt-3 text-sm font-semibold text-azul">
            Combinado! Sua mensagem já pede ao atendente uma indicação de {nome}.
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Resumo({
  m,
  porCodigo,
  total,
  loja,
  tenho,
  mensagem,
  temCpu,
  irPara,
  onRecomecar,
}: {
  m: Montagem;
  porCodigo: Map<string, Peca>;
  total: number;
  loja: Parte[];
  tenho: Parte[];
  mensagem: string;
  temCpu: boolean;
  irPara: (i: number) => void;
  onRecomecar: () => void;
}) {
  const itens = itensDaMontagem(m, porCodigo);
  const passoDa = (parte: Parte) => {
    const i = PASSOS.findIndex((p) => p.id === parte);
    return i >= 0 ? i : I_EXTRAS;
  };
  const linhasCpu = PARTES_CPU.map((parte) => {
    const item = itens.find((i) => i.parte === parte);
    return { parte, item, loja: loja.includes(parte), sem: m[parte] === "sem", tenho: tenho.includes(parte) };
  }).filter((l) => l.item || l.loja || l.sem || l.tenho);
  const extras = itens.filter((i) => !PARTES_CPU.includes(i.parte));

  const Linha = ({ parte, item, nota, marca }: { parte: Parte; item?: (typeof itens)[number]; nota?: string; marca?: "tenho" | "loja" }) => (
    <li className="flex items-center gap-3 py-3">
      <span className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-fundo p-1.5 sm:size-[72px]">
        {item ? (
          <Foto peca={item.peca} tamanho={72} />
        ) : marca === "tenho" ? (
          <IconeCheck className="size-7 text-zap" />
        ) : marca === "loja" ? (
          <span className="text-2xl font-extrabold text-amarelo">?</span>
        ) : (
          <IconeCheck className="size-7 text-azul/40" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold uppercase tracking-wide text-azul">{NOME_PARTE[parte]}</span>
        <span className="line-clamp-2 text-[15px] font-medium leading-snug text-texto">
          {item ? `${item.qtd > 1 ? `${item.qtd}x ` : ""}${nomeBonito(item.peca.nome)}` : nota}
        </span>
        <button type="button" onClick={() => irPara(passoDa(parte))} className="mt-0.5 text-sm font-semibold text-azul hover:underline">
          Trocar
        </button>
      </span>
      {item ? (
        <span className="shrink-0 text-right text-lg font-extrabold text-marinho estreito">{formatarPreco(item.peca.preco * item.qtd)}</span>
      ) : null}
    </li>
  );

  return (
    <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 rounded-3xl bg-white px-4 py-2 shadow-suave ring-1 ring-linha sm:px-6">
        <ul className="divide-y divide-linha">
          {linhasCpu.length ? (
            linhasCpu.map((l) => (
              <Linha
                key={l.parte}
                parte={l.parte}
                item={l.item}
                nota={
                  l.sem
                    ? l.parte === "video"
                      ? "Vídeo do processador"
                      : "Cooler que vem com o processador"
                    : l.tenho
                      ? "Você já tem (não entra no pedido)"
                      : "Um atendente indica na conversa"
                }
                marca={l.tenho ? "tenho" : l.loja ? "loja" : undefined}
              />
            ))
          ) : (
            <li className="py-6 text-center text-suave">Nenhuma peça escolhida ainda.</li>
          )}
        </ul>
        {extras.length ? (
          <>
            <p className="mt-3 border-t border-linha pt-3 text-xs font-bold uppercase tracking-[0.14em] text-suave">Periféricos</p>
            <ul className="divide-y divide-linha">
              {extras.map((i) => (
                <Linha key={i.parte} parte={i.parte} item={i} />
              ))}
            </ul>
          </>
        ) : null}
      </div>

      <div className="min-w-0 xl:sticky xl:top-[170px] xl:self-start">
        <div className="rounded-3xl bg-white p-5 shadow-alta ring-1 ring-linha">
          <div className="flex items-end justify-between">
            <span className="text-suave">Total estimado</span>
            <span className="text-4xl font-extrabold text-marinho estreito">{formatarPreco(total)}</span>
          </div>
          {loja.length ? (
            <p className="mt-3 rounded-xl bg-amarelo/15 px-3 py-2 text-sm leading-snug text-marinho">
              <b>Falta {loja.map(nomeMinusculo).join(", ")}.</b> Pode enviar assim mesmo: na conversa, um atendente confere o estoque
              das lojas, sugere a melhor opção para o seu PC e vê se dá para encomendar. O valor dessas peças é combinado com ele.
            </p>
          ) : null}
          {temCpu ? (
            <a
              {...escolherLoja(mensagem)}
              data-metrica="montador:finalizar"
              className="button button--lg button--zap mt-4 h-14 w-full text-[17px]"
            >
              <IconeWhatsApp /> Finalizar compra pelo WhatsApp
            </a>
          ) : (
            <button type="button" onClick={() => irPara(0)} className="button button--lg button--danger mt-4 h-14 w-full">
              Começar pelo processador
            </button>
          )}
          <p className="mt-2.5 text-center text-xs leading-relaxed text-suave">
            Você escolhe a loja e a lista vai pronta no WhatsApp, com o link das fotos. A equipe confirma preço, estoque, montagem e
            pagamento na conversa.
          </p>
        </div>
        <button type="button" onClick={onRecomecar} className="mx-auto mt-3 block px-2 py-2 text-sm text-suave hover:text-vermelho">
          Recomeçar a montagem
        </button>
      </div>
    </div>
  );
}
