'use client';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { FunctionSquare } from 'lucide-react';

type DomainRef = { id: string; display_name: string };
type PropertyRef = { id: string; display_name: string; user_visible?: boolean };

type Op = 'SUM' | 'AVG' | 'MIN' | 'MAX' | 'COUNT';
type SourceKind = 'property' | 'domain';

export type AggregationMapping = {
  type: 'aggregation';
  op: Op;
  source:
    | { type: 'property'; domainId: string; propertyId: string }
    | { type: 'domain'; domainId: string };
  scope: { fromDomainId: string; path: Array<{ toDomainId: string; viaPropertyId: string }> };
  where: Array<{
    left: { type: 'property'; domainId: string; propertyId: string };
    op: string;
    right: any;
  }>;
};

export function AggregationBuilder({
  boardId,
  onChange,
}: {
  boardId: string;
  onChange: (mapping: AggregationMapping | null, valid: boolean, natural: string) => void;
}) {
  const [domains, setDomains] = useState<DomainRef[]>([]);
  const [propsByDomain, setPropsByDomain] = useState<Record<string, PropertyRef[]>>({});
  const [scopeDomainId, setScopeDomainId] = useState<string>('');

  const [op, setOp] = useState<Op | null>(null);
  const [opOpen, setOpOpen] = useState(false);
  const [sourceKind, setSourceKind] = useState<SourceKind>('property');
  const [srcDomain, setSrcDomain] = useState('');
  const [srcProp, setSrcProp] = useState('');
  const [path, setPath] = useState<Array<{ toDomainId: string; viaPropertyId: string }>>([]);
  const [filters, setFilters] = useState<
    Array<{ domainId: string; propertyId: string; op: string; right: string }>
  >([]);
  const [showPath, setShowPath] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const b = await api<{ id: string; name: string; scope_domain_id: string }>(
          `/boards/${boardId}`,
        );
        setScopeDomainId(b.scope_domain_id);
      } catch {}
      try {
        const ds = await api<DomainRef[]>('/domains');
        setDomains(ds);
        const dict: Record<string, PropertyRef[]> = {};
        for (const d of ds) {
          try {
            const list = await api<PropertyRef[]>(`/domains/${d.id}/properties`);
            dict[d.id] = list.filter((p) => p.user_visible !== false);
          } catch {
            dict[d.id] = [];
          }
        }
        setPropsByDomain(dict);
      } catch {}
    })();
  }, [boardId]);

  const natural = useMemo(() => {
    if (!scopeDomainId) return '';
    const opMap: Record<string, string> = {
      SUM: 'Soma',
      AVG: 'Média',
      MIN: 'Mínimo',
      MAX: 'Máximo',
      COUNT: 'Contagem',
    };
    if (!op) return '';
    const d = (id?: string) => domains.find((x) => x.id === id)?.display_name ?? id ?? 'domínio';
    const p = (dom?: string, pid?: string) =>
      (propsByDomain[dom ?? ''] || []).find((x) => x.id === pid)?.display_name ??
      pid ??
      'propriedade';
    let src =
      sourceKind === 'property' ? `${p(srcDomain, srcProp)} de ${d(srcDomain)}` : d(srcDomain);
    let pathText = '';
    if (showPath && path.length) {
      pathText =
        ' ' +
        path
          .map(
            (step, i) =>
              `→ ${d(step.toDomainId)} (via ${p(i === 0 ? scopeDomainId : path[i - 1].toDomainId, step.viaPropertyId)})`,
          )
          .join(' ');
    }
    let whereText = '';
    if (filters.length) {
      const ftxt = filters
        .map((f) => `(${d(f.domainId)}.${p(f.domainId, f.propertyId)} ${f.op} ${f.right})`)
        .join(' AND ');
      whereText = ` com filtros: ${ftxt}`;
    }
    return `${opMap[op]} de ${src}${pathText} do ${d(scopeDomainId)}${whereText}`;
  }, [
    op,
    sourceKind,
    srcDomain,
    srcProp,
    path,
    filters,
    domains,
    propsByDomain,
    scopeDomainId,
    showPath,
  ]);

  const mapping = useMemo<AggregationMapping | null>(() => {
    if (!op) return null;
    const forcedKind: SourceKind = op === 'COUNT' ? 'domain' : sourceKind;
    if (!scopeDomainId || !srcDomain || (forcedKind === 'property' && !srcProp)) return null;
    const src =
      forcedKind === 'property'
        ? { type: 'property' as const, domainId: srcDomain, propertyId: srcProp }
        : { type: 'domain' as const, domainId: srcDomain };
    const where = filters.map((f) => ({
      left: { type: 'property' as const, domainId: f.domainId, propertyId: f.propertyId },
      op: f.op,
      right: tryParse(f.right),
    }));
    return {
      type: 'aggregation',
      op,
      source: src,
      scope: { fromDomainId: scopeDomainId, path: path.slice() },
      where,
    };
  }, [op, sourceKind, srcDomain, srcProp, filters, scopeDomainId, path]);

  useEffect(() => {
    onChange(mapping, Boolean(mapping), natural);
  }, [mapping, natural, onChange]);

  const opLabel = {
    SUM: 'Soma',
    AVG: 'Média',
    MIN: 'Mínimo',
    MAX: 'Máximo',
    COUNT: 'Contagem',
  } as const;

  return (
    <div className="space-y-4">
      {/* Operação */}
      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">Operação</label>
        <Popover open={opOpen} onOpenChange={setOpOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              className="h-10 border border-border bg-background hover:bg-accent px-3 flex items-center gap-2"
            >
              <FunctionSquare className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">{op ? opLabel[op] : 'Escolha a operação'}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[200px] p-2 bg-background flex flex-col gap-1">
            {(['SUM', 'AVG', 'MIN', 'MAX', 'COUNT'] as Op[]).map((o) => (
              <button
                key={o}
                className={`w-full cursor-pointer text-left px-2 py-1 rounded-md hover:bg-accent text-sm ${op === o ? 'bg-accent' : ''}`}
                onClick={() => {
                  setOp(o);
                  setOpOpen(false);
                }}
              >
                {opLabel[o]}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>

      {/* Fonte */}
      <div className="space-y-2">
        <div className="text-xs text-muted-foreground">Fonte</div>
        {op !== 'COUNT' ? (
          <div className="flex gap-3 text-sm">
            {(['property'] as SourceKind[]).map((k) => (
              <label key={k} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="srcKind"
                  checked={true}
                  readOnly
                  className="accent-[var(--brand)]"
                />{' '}
                Propriedade
              </label>
            ))}
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">
            Para contagem, selecione apenas o domínio
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <select
            className="h-10 rounded-md border border-border bg-background px-3 text-sm"
            value={srcDomain}
            onChange={(e) => {
              setSrcDomain(e.target.value);
              setSrcProp('');
            }}
          >
            <option value="">Escolha o domínio…</option>
            {domains.map((d) => (
              <option key={d.id} value={d.id}>
                {d.display_name}
              </option>
            ))}
          </select>
          {op !== 'COUNT' && (
            <select
              className="h-10 rounded-md border border-border bg-background px-3 text-sm"
              value={srcProp}
              onChange={(e) => setSrcProp(e.target.value)}
              disabled={!srcDomain}
            >
              <option value="">Escolha a propriedade…</option>
              {(propsByDomain[srcDomain] || []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Caminho a partir do escopo (opcional, avançado) */}
      <div className="space-y-2">
        <button
          type="button"
          className="text-xs text-brand hover:underline"
          onClick={() => setShowPath((s) => !s)}
        >
          {showPath ? 'Ocultar relações' : 'Ajustar relações (opcional)'}
        </button>
        {showPath && (
          <div className="rounded-md border border-border p-2 space-y-2">
            <div className="text-xs">
              Início: <span className="font-medium">{labelDomain(domains, scopeDomainId)}</span>
            </div>
            {path.map((step, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-2">
                <select
                  className="h-9 rounded-md border border-border bg-background px-2 text-sm"
                  value={step.viaPropertyId}
                  onChange={(e) => updatePath(idx, { viaPropertyId: e.target.value })}
                >
                  <option value="">Via propriedade…</option>
                  {(propsByDomain[idx === 0 ? scopeDomainId : path[idx - 1].toDomainId] || []).map(
                    (pp) => (
                      <option key={pp.id} value={pp.id}>
                        {pp.display_name}
                      </option>
                    ),
                  )}
                </select>
                <select
                  className="h-9 rounded-md border border-border bg-background px-2 text-sm"
                  value={step.toDomainId}
                  onChange={(e) => updatePath(idx, { toDomainId: e.target.value })}
                >
                  <option value="">Para domínio…</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.display_name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
            <Button
              variant="ghost"
              className="h-8 px-2"
              onClick={() => setPath((prev) => [...prev, { toDomainId: '', viaPropertyId: '' }])}
            >
              + Adicionar passo
            </Button>
          </div>
        )}
      </div>

      {/* Filtros */}
      <div className="space-y-2">
        <div className="text-xs text-muted-foreground">Filtros</div>
        <div className="space-y-2">
          {filters.map((f, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_110px_1fr_24px] gap-2 items-center">
              <select
                className="h-9 rounded-md border border-border bg-background px-2 text-sm"
                value={f.domainId}
                onChange={(e) => updateFilter(idx, { domainId: e.target.value, propertyId: '' })}
              >
                <option value="">Domínio…</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.display_name}
                  </option>
                ))}
              </select>
              <select
                className="h-9 rounded-md border border-border bg-background px-2 text-sm"
                value={f.propertyId}
                onChange={(e) => updateFilter(idx, { propertyId: e.target.value })}
                disabled={!f.domainId}
              >
                <option value="">Propriedade…</option>
                {(propsByDomain[f.domainId] || []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.display_name}
                  </option>
                ))}
              </select>
              <select
                className="h-9 rounded-md border border-border bg-background px-2 text-sm"
                value={f.op}
                onChange={(e) => updateFilter(idx, { op: e.target.value })}
              >
                <option value="=">=</option>
                <option value=">">&gt;</option>
                <option value="<">&lt;</option>
                <option value=">=">&gt;=</option>
                <option value="<=">&lt;=</option>
                <option value="!=">!=</option>
                <option value="IN">IN</option>
                <option value="CONTAINS">CONTAINS</option>
              </select>
              <Input
                value={f.right}
                onChange={(e) => updateFilter(idx, { right: e.target.value })}
                placeholder="valor"
              />
              <button className="text-destructive" onClick={() => removeFilter(idx)}>
                Remover
              </button>
            </div>
          ))}
          <Button
            variant="ghost"
            className="h-8 px-2"
            onClick={() =>
              setFilters((prev) => [...prev, { domainId: '', propertyId: '', op: '=', right: '' }])
            }
          >
            + Adicionar filtro
          </Button>
        </div>
      </div>

      {/* Preview natural */}
      <div className="rounded-md border border-border bg-card p-3 text-sm whitespace-pre-wrap">
        {natural}
      </div>
    </div>
  );

  function labelDomain(list: DomainRef[], id?: string) {
    return list.find((x) => x.id === id)?.display_name ?? id ?? '';
  }
  function updatePath(
    index: number,
    patch: Partial<{ toDomainId: string; viaPropertyId: string }>,
  ) {
    setPath((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }
  function updateFilter(
    index: number,
    patch: Partial<{ domainId: string; propertyId: string; op: string; right: string }>,
  ) {
    setFilters((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }
}

function tryParse(v: string): any {
  if (v === '') return '';
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
}
