"use client";
import { AppShell } from '@/components/app-shell';
import { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

type Domain = { id: string; display_name: string };
type Property = { id: string; display_name: string };

export default function MappingDocsPage() {
  const [jsonText, setJsonText] = useState('');
  const [domains, setDomains] = useState<Domain[]>([]);
  const [propsByDomain, setPropsByDomain] = useState<Record<string, Property[]>>({});

  useEffect(() => {
    (async () => {
      try {
        const ds = await api<Domain[]>('/domains');
        setDomains(ds);
        const dict: Record<string, Property[]> = {};
        for (const d of ds) {
          try { dict[d.id] = await api<Property[]>(`/domains/${d.id}/properties`); } catch { dict[d.id] = []; }
        }
        setPropsByDomain(dict);
      } catch {}
    })();
  }, []);

  const explanation = useMemo(() => {
    if (!jsonText.trim()) return '';
    try { return explainMapping(JSON.parse(jsonText), domains, propsByDomain); }
    catch (e: any) { return `JSON inválido: ${e?.message ?? ''}`; }
  }, [jsonText, domains, propsByDomain]);

  return (
    <AppShell>
      <div className="space-y-6">
        <h1 className="accent-text text-2xl font-semibold">Mapping: Especificação e Exemplos</h1>
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Conceito</h2>
          <p className="text-sm text-muted-foreground">O mapping define como um campo é preenchido: manual, referência direta de propriedade ou cálculo (agregação) com filtros.</p>
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">Formato</h3>
          <div className="text-sm">
            <p className="mb-1">1) Manual (implícito quando mapping é null):</p>
            <pre className="p-3 bg-card rounded-md border border-border text-xs overflow-auto">null</pre>
            <p className="mt-3 mb-1">2) Referência direta de propriedade:</p>
            <pre className="p-3 bg-card rounded-md border border-border text-xs overflow-auto">{`{
  "type": "property",
  "domainId": "<uuid>",
  "propertyId": "<uuid>"
}`}</pre>
            <p className="mt-3 mb-1">3) Agregação (MVP futuro):</p>
            <pre className="p-3 bg-card rounded-md border border-border text-xs overflow-auto">{`{
  "type": "aggregation",
  "op": "SUM" | "AVG" | "MIN" | "MAX" | "COUNT",
  "source": { "type": "property", "domainId": "<uuid>", "propertyId": "<uuid>" },
  "scope": {
    "fromDomainId": "<uuid>",
    "join": { "foreignDomainId": "<uuid>", "viaPropertyId": "<uuid>" }
  },
  "where": [
    { "left": {"type":"property","domainId":"<uuid>","propertyId":"<uuid>"}, "op": ">", "right": 0 },
    { "left": {"type":"property","domainId":"<uuid>","propertyId":"<uuid>"}, "op": "IN", "right": ["A","B"] }
  ]
}`}</pre>
          </div>
        </section>
        <section className="space-y-2">
          <h3 className="font-semibold">Explicador</h3>
          <p className="text-sm text-muted-foreground">Cole um JSON de mapping para ver a explicação em linguagem natural.</p>
          <textarea className="w-full h-40 rounded-md border border-border bg-background p-3 text-sm" value={jsonText} onChange={(e)=>setJsonText(e.target.value)} placeholder="Cole aqui o JSON de mapping" />
          <div className="rounded-md border border-border bg-card p-3 text-sm whitespace-pre-wrap">{explanation}</div>
        </section>
      </div>
    </AppShell>
  );
}

function explainMapping(mapping: any, domains: Domain[], propsByDomain: Record<string, Property[]>) {
  const resolveName = (domainId?: string, propertyId?: string) => {
    const d = domains.find((x) => x.id === (domainId ?? ''));
    const p = propertyId ? (propsByDomain[domainId ?? ''] || []).find((x) => x.id === propertyId) : undefined;
    return {
      domain: d?.display_name ?? domainId ?? 'domínio desconhecido',
      property: p?.display_name ?? propertyId ?? 'propriedade desconhecida',
    };
  };

  if (mapping == null) return 'Campo preenchido manualmente pelo usuário.';
  if (mapping.type === 'property') {
    const r = resolveName(mapping.domainId, mapping.propertyId);
    return `Valor da propriedade "${r.property}" do domínio "${r.domain}".`;
  }
  if (mapping.type === 'aggregation') {
    const opMap: Record<string, string> = { SUM: 'soma', AVG: 'média', MIN: 'mínimo', MAX: 'máximo', COUNT: 'contagem' };
    const op = opMap[mapping.op] ?? mapping.op;
    const src = mapping.source?.type === 'property' ? resolveName(mapping.source.domainId, mapping.source.propertyId) : { domain: 'desconhecido', property: 'desconhecido' };
    let text = `Agregação (${op}) da propriedade "${src.property}" do domínio "${src.domain}"`;
    if (mapping.scope) {
      const from = resolveName(mapping.scope.fromDomainId, undefined).domain;
      const joinDom = resolveName(mapping.scope.join?.foreignDomainId, mapping.scope.join?.viaPropertyId).domain;
      text += ` relacionada ao escopo (a partir de "${from}" ligando com "${joinDom}")`;
    }
    if (Array.isArray(mapping.where) && mapping.where.length) {
      const parts = mapping.where.map((w: any) => {
        const left = w.left?.type === 'property' ? resolveName(w.left.domainId, w.left.propertyId) : { domain: 'desconhecido', property: 'desconhecido' };
        const right = typeof w.right === 'object' ? JSON.stringify(w.right) : String(w.right);
        return `(${left.domain}.${left.property} ${w.op} ${right})`;
      });
      text += ` com filtros: ${parts.join(' AND ')}`;
    }
    return text + '.';
  }
  return 'Tipo de mapping não reconhecido.';
}

