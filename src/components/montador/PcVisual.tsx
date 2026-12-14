"use client";

import type { Parte, Peca } from "@/lib/montador";

// Desenho do PC (gabinete aberto, visto de lado) que vai se montando conforme o
// cliente escolhe as pecas. Parte ainda vazia aparece tracejada com o nome; a parte
// do passo atual pisca em amarelo; "a loja indica" fica tracejada em amarelo com "?".
// Tocar numa parte leva para o passo dela.

export type EstadoParte = { peca: Peca | null; qtd: number; loja: boolean; sem: boolean; tenho?: boolean };

type Props = {
  partes: Partial<Record<Parte, EstadoParte>>;
  atual: string;
  onIr?: (parte: Parte) => void;
  /** Miniatura (barra de baixo no celular): sem textos e sem clique. */
  mini?: boolean;
};

const VAZIO: EstadoParte = { peca: null, qtd: 0, loja: false, sem: false, tenho: false };

function Fan({ cx, cy, r, gira = true, rgb = false }: { cx: number; cy: number; r: number; gira?: boolean; rgb?: boolean }) {
  const k = r / 20;
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <circle r={r} fill="#0b1426" stroke={rgb ? "url(#pc-rgb)" : "#3a4a66"} strokeWidth={rgb ? 3 : 1.5} className={rgb ? "pc-rgb" : undefined} />
      <g className={gira ? "pc-gira" : undefined}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path
            key={a}
            transform={`rotate(${a}) scale(${k})`}
            d="M0 0 C5 -3 11 -11 4 -18 C-1 -12 -4 -6 0 0Z"
            fill={rgb ? "#2b3c5e" : "#25324b"}
          />
        ))}
        <circle r={5 * k} fill="#11203a" stroke="#4a5b7a" strokeWidth={1} />
      </g>
    </g>
  );
}

function Fantasma({
  x,
  y,
  w,
  h,
  rotulo,
  ativo,
  loja,
  tenho = false,
  rx = 6,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  rotulo: string;
  ativo: boolean;
  loja: boolean;
  tenho?: boolean;
  rx?: number;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={rx}
        fill={ativo ? "rgb(255 198 26 / 0.12)" : tenho ? "rgb(31 168 85 / 0.12)" : loja ? "rgb(255 198 26 / 0.06)" : "rgb(255 255 255 / 0.03)"}
        stroke={ativo || loja ? "#ffc61a" : tenho ? "#1fa855" : "rgb(255 255 255 / 0.35)"}
        strokeWidth={ativo ? 2 : 1.2}
        strokeDasharray="5 4"
        className={ativo ? "pc-pisca" : undefined}
      />
      <text
        x={x + w / 2}
        y={y + h / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={Math.min(11, Math.max(8, h / 3))}
        fontWeight={700}
        fill={ativo || loja ? "#ffc61a" : tenho ? "#5fd68e" : "rgb(255 255 255 / 0.55)"}
      >
        {tenho ? `${rotulo} ✓` : loja ? `${rotulo} ?` : rotulo}
      </text>
    </g>
  );
}

export default function PcVisual({ partes, atual, onIr, mini = false }: Props) {
  const e = (p: Parte) => partes[p] ?? VAZIO;
  const cpu = e("cpu");
  const placa = e("placa");
  const memoria = e("memoria");
  const disco = e("armazenamento");
  const video = e("video");
  const cooler = e("cooler");
  const fonte = e("fonte");
  const gabinete = e("gabinete");

  const marcaCpu = cpu.peca ? (/ryzen|amd|athlon/i.test(cpu.peca.nome) ? "AMD" : "INTEL") : "";
  const coolerVisivel = cooler.peca || (cooler.sem && cpu.peca);
  const nvme = disco.peca?.nvme;
  const fansGabinete = gabinete.peca ? gabinete.peca.fans || gabinete.peca.rgb || /gamer/i.test(gabinete.peca.nome) : false;

  // Cada parte clicavel: um <g> com role=button.
  const clicavel = (parte: Parte, rotulo: string) => mini || !onIr ? {} : ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `${rotulo}: ${partes[parte]?.peca ? "trocar" : "escolher"}`,
    onClick: () => onIr(parte),
    onKeyDown: (ev: React.KeyboardEvent) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        onIr(parte);
      }
    },
    className: "pc-clicavel",
  });

  return (
    <svg
      viewBox="0 0 360 400"
      className={`h-full w-full ${mini ? "pc-mini" : ""}`}
      role={mini ? undefined : "group"}
      aria-label={mini ? undefined : "Seu PC sendo montado"}
      aria-hidden={mini || undefined}
    >
      <defs>
        <linearGradient id="pc-rgb" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e02b20" />
          <stop offset="0.35" stopColor="#ffc61a" />
          <stop offset="0.7" stopColor="#2ea3f2" />
          <stop offset="1" stopColor="#c03cf2" />
        </linearGradient>
        <linearGradient id="pc-chip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9edf3" />
          <stop offset="1" stopColor="#9aa6b8" />
        </linearGradient>
        <linearGradient id="pc-vidro" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(255 255 255 / 0.10)" />
          <stop offset="0.45" stopColor="rgb(255 255 255 / 0.02)" />
          <stop offset="1" stopColor="rgb(255 255 255 / 0.06)" />
        </linearGradient>
        <radialGradient id="pc-brilho" cx="0.75" cy="0.4" r="0.7">
          <stop offset="0" stopColor="rgb(46 163 242 / 0.35)" />
          <stop offset="1" stopColor="rgb(46 163 242 / 0)" />
        </radialGradient>
      </defs>

      {/* Gabinete */}
      <g {...clicavel("gabinete", "Gabinete")}>
        {gabinete.peca ? (
          <g key={gabinete.peca.codigo} className="pc-encaixa">
            <rect x="8" y="8" width="344" height="384" rx="22" fill="#060d1c" stroke={gabinete.peca.rgb ? "url(#pc-rgb)" : "#2c3b57"} strokeWidth={gabinete.peca.rgb ? 3 : 2} className={gabinete.peca.rgb ? "pc-rgb" : undefined} />
            <rect x="8" y="8" width="344" height="384" rx="22" fill="url(#pc-brilho)" />
          </g>
        ) : (
          <rect
            x="8"
            y="8"
            width="344"
            height="384"
            rx="22"
            fill="rgb(255 255 255 / 0.02)"
            stroke={atual === "gabinete" || gabinete.loja ? "#ffc61a" : "rgb(255 255 255 / 0.3)"}
            strokeWidth={atual === "gabinete" ? 2.5 : 1.5}
            strokeDasharray="8 6"
            className={atual === "gabinete" ? "pc-pisca" : undefined}
          />
        )}
        {!gabinete.peca ? (
          <text x="180" y="384" textAnchor="middle" fontSize="10" fontWeight={700} fill={atual === "gabinete" || gabinete.loja ? "#ffc61a" : "rgb(255 255 255 / 0.5)"}>
            {gabinete.tenho ? "Gabinete ✓ (seu)" : gabinete.loja ? "Gabinete ?" : "Gabinete"}
          </text>
        ) : null}
        {/* Fans da frente */}
        {fansGabinete
          ? [92, 172, 252].map((cy, i) => (
              <g key={cy} className="pc-encaixa" style={{ animationDelay: `${120 + i * 90}ms` }}>
                <Fan cx={308} cy={cy} r={30} rgb />
              </g>
            ))
          : null}
      </g>

      {/* Placa-mae */}
      <g {...clicavel("placa", "Placa-mãe")}>
        {placa.peca ? (
          <g key={placa.peca.codigo} className="pc-encaixa">
            <rect x="34" y="34" width="220" height="244" rx="8" fill="#123058" stroke="#2b5288" strokeWidth="1.5" />
            <path d="M48 60h40M48 70h28M48 250h70M190 250h50M240 60v60M232 60v40M60 150h30v40" stroke="#2b5c99" strokeWidth="1.5" fill="none" />
            <rect x="44" y="42" width="34" height="14" rx="2" fill="#0b1f3d" />
            <rect x="220" y="196" width="24" height="24" rx="3" fill="#0b1f3d" stroke="#2b5288" />
            <circle cx="60" cy="270" r="3" fill="#ffc61a" />
          </g>
        ) : (
          <Fantasma x={34} y={34} w={220} h={244} rotulo="Placa-mãe" ativo={atual === "placa"} loja={placa.loja} tenho={placa.tenho} rx={8} />
        )}
      </g>

      {/* Memorias: 4 encaixes */}
      <g {...clicavel("memoria", "Memória")}>
        {[0, 1, 2, 3].map((i) => {
          const x = 192 + i * 13;
          const cheio = memoria.peca && i < Math.min(4, memoria.qtd);
          return cheio ? (
            <g key={`${memoria.peca!.codigo}-${i}`} className="pc-encaixa" style={{ animationDelay: `${i * 70}ms` }}>
              <rect x={x} y={56} width={9} height={100} rx={2} fill={memoria.peca!.rgb ? "url(#pc-rgb)" : "#e02b20"} className={memoria.peca!.rgb ? "pc-rgb" : undefined} />
              <rect x={x + 2} y={62} width={5} height={88} rx={1} fill="rgb(0 0 0 / 0.25)" />
            </g>
          ) : (
            <rect
              key={i}
              x={x}
              y={56}
              width={9}
              height={100}
              rx={2}
              fill="rgb(255 255 255 / 0.04)"
              stroke={atual === "memoria" || memoria.loja ? "#ffc61a" : "rgb(255 255 255 / 0.3)"}
              strokeDasharray="4 3"
              className={atual === "memoria" ? "pc-pisca" : undefined}
            />
          );
        })}
        {!memoria.peca ? (
          <text x="217" y="170" textAnchor="middle" fontSize="9" fontWeight={700} fill={atual === "memoria" || memoria.loja ? "#ffc61a" : "rgb(255 255 255 / 0.55)"}>
            {memoria.tenho ? "Memória ✓" : memoria.loja ? "Memória ?" : "Memória"}
          </text>
        ) : null}
      </g>

      {/* Processador */}
      <g {...clicavel("cpu", "Processador")}>
        {cpu.peca ? (
          <g key={cpu.peca.codigo} className="pc-encaixa">
            <rect x="96" y="64" width="64" height="64" rx="6" fill="url(#pc-chip)" stroke="#d0d7e2" />
            <rect x="104" y="72" width="48" height="48" rx="4" fill="none" stroke="#7d899c" strokeWidth="1" />
            <text x="128" y="100" textAnchor="middle" fontSize="11" fontWeight={800} fill="#1c2a44">
              {marcaCpu}
            </text>
          </g>
        ) : (
          <Fantasma x={96} y={64} w={64} h={64} rotulo="CPU" ativo={atual === "cpu"} loja={cpu.loja} tenho={cpu.tenho} />
        )}
      </g>

      {/* Cooler do processador (por cima do processador) */}
      <g {...clicavel("cooler", "Cooler")}>
        {coolerVisivel ? (
          <g key={cooler.peca?.codigo ?? "box"} className="pc-encaixa">
            {cooler.peca?.water ? (
              <>
                <rect x="40" y="14" width="200" height="14" rx="4" fill="#1b2740" stroke="#3a4a66" />
                <path d="M110 30 C 110 50, 118 56, 118 70 M146 30 C 146 50, 138 56, 138 70" stroke="#2a3a58" strokeWidth="5" fill="none" />
              </>
            ) : null}
            <Fan cx={128} cy={96} r={cooler.peca ? 36 : 28} rgb={Boolean(cooler.peca?.rgb)} />
          </g>
        ) : cpu.peca && atual !== "cooler" && !cooler.loja ? null : (
          <circle
            cx="128"
            cy="96"
            r="40"
            fill="none"
            stroke={atual === "cooler" || cooler.loja ? "#ffc61a" : "rgb(255 255 255 / 0.25)"}
            strokeDasharray="5 4"
            strokeWidth={atual === "cooler" ? 2 : 1.2}
            className={atual === "cooler" ? "pc-pisca" : undefined}
          />
        )}
      </g>

      {/* Placa de video */}
      <g {...clicavel("video", "Placa de vídeo")}>
        {video.peca ? (
          <g key={video.peca.codigo} className="pc-encaixa">
            <rect x="30" y="178" width="236" height="52" rx="7" fill="#141c2c" stroke="#38465f" strokeWidth="1.5" />
            <rect x="30" y="226" width="236" height="5" rx="2" fill="#e02b20" />
            <Fan cx={98} cy={204} r={21} />
            <Fan cx={178} cy={204} r={21} />
            <text x="244" y="208" textAnchor="middle" fontSize="8" fontWeight={800} fill="#ffc61a">
              {/rx|radeon/i.test(video.peca.nome) ? "RX" : "GPU"}
            </text>
          </g>
        ) : video.sem ? null : (
          <Fantasma x={30} y={178} w={236} h={52} rotulo="Placa de vídeo" ativo={atual === "video"} loja={video.loja} tenho={video.tenho} />
        )}
      </g>

      {/* SSD: M.2 na placa ou SATA em cima da fonte */}
      <g {...clicavel("armazenamento", "SSD")}>
        {disco.peca ? (
          nvme ? (
            <g key={disco.peca.codigo} className="pc-encaixa">
              <rect x="70" y="244" width="84" height="16" rx="3" fill="#0d1a30" stroke="#ffc61a" strokeWidth="1" />
              <text x="112" y="255" textAnchor="middle" fontSize="7" fontWeight={800} fill="#ffc61a">NVMe</text>
            </g>
          ) : (
            <g key={disco.peca.codigo} className="pc-encaixa">
              <rect x="206" y="300" width="66" height="34" rx="4" fill="#1a2438" stroke="#56688a" />
              <text x="239" y="320" textAnchor="middle" fontSize="8" fontWeight={800} fill="#c9d3e3">SSD</text>
            </g>
          )
        ) : (
          <Fantasma x={206} y={300} w={66} h={34} rotulo="SSD" ativo={atual === "armazenamento"} loja={disco.loja} tenho={disco.tenho} />
        )}
      </g>

      {/* Fonte */}
      <g {...clicavel("fonte", "Fonte")}>
        {fonte.peca ? (
          <g key={fonte.peca.codigo} className="pc-encaixa">
            <rect x="30" y="296" width="160" height="70" rx="6" fill="#111a2b" stroke="#38465f" strokeWidth="1.5" />
            <Fan cx={78} cy={331} r={24} gira={false} />
            <text x="150" y="336" textAnchor="middle" fontSize="12" fontWeight={800} fill="#ffffff">
              {fonte.peca.watts ? `${fonte.peca.watts}W` : "ATX"}
            </text>
          </g>
        ) : (
          <Fantasma x={30} y={296} w={160} h={70} rotulo="Fonte" ativo={atual === "fonte"} loja={fonte.loja} tenho={fonte.tenho} />
        )}
      </g>

      {/* Vidro lateral por cima de tudo */}
      {gabinete.peca ? <rect x="8" y="8" width="344" height="384" rx="22" fill="url(#pc-vidro)" pointerEvents="none" /> : null}
    </svg>
  );
}
