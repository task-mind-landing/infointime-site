-- Site Info In Time - categoria USADOS (18/12/2026). Idempotente.
-- Usados nao existem no Shop 9: ficam numa tabela propria do site e entram no
-- catalogo (it_site_catalogo) com a categoria fixa USADOS. A Bianca nao enxerga
-- (ela busca pela it_buscar_produto, que so le o Shop 9).
-- Cadastro por enquanto direto no banco (insert/update nesta tabela).
-- Vendeu: update it_site_usados set vendido = true where codigo = '...';

create table if not exists public.it_site_usados (
  codigo text primary key,              -- ex.: USADO-1 (nao pode bater com codigo do Shop 9)
  nome text not null,
  marca text,
  preco numeric(12,2) not null,         -- valor total / a vista
  parcelas integer,                     -- ex.: 10 (null = sem parcelamento no anuncio)
  valor_parcela numeric(12,2),          -- ex.: 99.00
  descricao text,
  foto_url text,
  ordem integer not null default 0,
  ativo boolean not null default true,
  vendido boolean not null default false,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.it_site_usados enable row level security;

-- Muda o tipo de retorno (novas colunas no fim), por isso drop + create.
drop function if exists public.it_site_catalogo(text, text, integer, integer, text[], text);

create function public.it_site_catalogo(
  p_busca text default null,
  p_categoria text default null,
  p_limite integer default 24,
  p_offset integer default 0,
  p_codigos text[] default null,
  p_ordem text default 'relevancia'
)
returns table (codigo text, nome text, marca text, preco numeric, categoria text, foto_url text, total bigint,
               descricao text, parcelas integer, valor_parcela numeric)
language sql stable security definer
set search_path to 'public', 'extensions', 'pg_temp'
as $$
  with pol as (select * from public.it_site_politica()),
  ocultos as (
    select array_agg(upper(btrim(x))) a
    from regexp_split_to_table(coalesce((select valor from public.it_site_conteudo where chave = 'produtos_ocultos'), ''), '[,;\s]+') x
    where btrim(x) <> ''
  ),
  toks as (
    select array_agg(t) a from unnest(string_to_array(public.it_norm(coalesce(p_busca, '')), ' ')) t where t <> ''
  ),
  base as (
    select c.codigo, c.nome,
           case when public.it_norm(coalesce(c.marca, '')) ~ 'nao cadastrad' then null else c.marca end as marca,
           c.preco, public.it_site_categoria(p.classe) as categoria,
           case when c.tem_foto then p.foto_url end as foto_url,
           c.busca,
           null::text as descricao, null::integer as parcelas, null::numeric as valor_parcela
    from pol, public.it_candidatos_v2(pol.filiais, pol.tabela, pol.minimo, pol.teto) c
    join public.it_produtos p on p.ordem = c.ordem
    union all
    select u.codigo, u.nome, u.marca, u.preco, 'USADOS', nullif(u.foto_url, ''),
           public.it_norm(u.nome || ' ' || coalesce(u.marca, '') || ' usado usados seminovo'),
           u.descricao, u.parcelas, u.valor_parcela
    from public.it_site_usados u
    where u.ativo and not u.vendido
  ),
  filt as (
    select b.* from base b, toks, ocultos
    where (ocultos.a is null or not (upper(b.codigo) = any(ocultos.a)))
      and (p_codigos is null or b.codigo = any(p_codigos))
      and (p_categoria is null or p_categoria = '' or b.categoria = upper(p_categoria))
      and (toks.a is null or not exists (
            select 1 from unnest(toks.a) t where position(t in coalesce(b.busca, public.it_norm(b.nome))) = 0))
  )
  select f.codigo, f.nome, f.marca, f.preco, f.categoria, f.foto_url, count(*) over () as total,
         f.descricao, f.parcelas, f.valor_parcela
  from filt f
  order by
    case when p_codigos is not null then array_position(p_codigos, f.codigo) end,
    case when p_ordem = 'menor_preco' then f.preco end asc nulls last,
    case when p_ordem = 'maior_preco' then f.preco end desc nulls last,
    (f.foto_url is null), f.nome
  limit greatest(coalesce(p_limite, 24), 1) offset greatest(coalesce(p_offset, 0), 0)
$$;

revoke all on function public.it_site_catalogo(text, text, integer, integer, text[], text) from public, anon, authenticated;
grant execute on function public.it_site_catalogo(text, text, integer, integer, text[], text) to service_role;
