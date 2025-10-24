'use client';
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { FIELD_TYPE_MAP, FieldKind } from '@/lib/field-types';
import { api } from '@/lib/api';
import { AggregationBuilder, AggregationMapping } from '@/features/board/components/aggregation-builder';
import { DomainPropertySelect } from '@/features/shared';

type DomainRef = { id: string; display_name: string };
type PropertyRef = { id: string; display_name: string; user_visible?: boolean };

type MappingKind = 'manual' | 'property' | 'aggregation';

export function FieldCreateModal({
  open,
  onOpenChange,
  boardId,
  phaseId,
  type,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  boardId: string;
  phaseId: string;
  type: FieldKind;
  onCreated: () => Promise<void> | void;
}) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [mappingKind, setMappingKind] = useState<MappingKind>('manual');
  const [domains, setDomains] = useState<DomainRef[]>([]);
  const [domainId, setDomainId] = useState('');
  const [props, setProps] = useState<PropertyRef[]>([]);
  const [propId, setPropId] = useState('');
  const [options, setOptions] = useState<string[]>([]);
  const [newOption, setNewOption] = useState('');
  const [aggMap, setAggMap] = useState<AggregationMapping | null>(null);
  const [aggNatural, setAggNatural] = useState('');

  useEffect(() => {
    if (!open) return;
    setName('');
    setDesc('');
    setMappingKind('manual');
    setDomainId('');
    setPropId('');
    setProps([]);
    setOptions([]);
    setNewOption('');
    setAggMap(null);
    setAggNatural('');
    api<DomainRef[]>(`/domains`)
      .then(async (ds) => {
        setDomains(ds);
        try {
          const b = await api<{ id: string; scope_domain_id: string }>(`/boards/${boardId}`);
          setDomainId(b.scope_domain_id);
        const pr = await api<PropertyRef[]>(`/domains/${b.scope_domain_id}/properties`).catch(() => []);
        setProps(pr.filter(p=> p.user_visible !== false));
        } catch {}
      })
      .catch(() => setDomains([]));
  }, [open]);

  const chooseDomain = async (id: string) => {
    setDomainId(id);
    setPropId('');
    setProps([]);
    if (id) {
      try {
        const p = await api<PropertyRef[]>(`/domains/${id}/properties`);
        setProps(p.filter(pp=> pp.user_visible !== false));
      } catch {}
    }
  };

  const createField = async () => {
    try {
      let mapping: any = null;
      if (mappingKind === 'property') {
        mapping = { type: 'property', domainId, propertyId: propId };
      } else if (mappingKind === 'aggregation') {
        mapping = aggMap;
        if (!mapping) {
          toast.error('Defina a agregação');
          return;
        }
      }

      const payload = {
        displayName: name,
        dataType: type,
        order: 0,
        visibleInAllPhases: false,
        sourceType: mappingKind === 'manual' ? 'manual' : 'api',
        configJson: { description: desc, mapping },
      };

      const field = await api<{ id: string }>(`/boards/${boardId}/fields`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await api(`/boards/${boardId}/fields/${field.id}/visibility/${phaseId}`, { method: 'POST' });
      if (type === 'select' && options.length > 0) {
        for (let i = 0; i < options.length; i++) {
          const val = options[i];
          if (val.trim())
            await api(`/boards/${boardId}/fields/${field.id}/options`, {
              method: 'POST',
              body: JSON.stringify({ value: val, order: i }),
            });
        }
      }
      toast.success('Campo criado');
      onOpenChange(false);
      await onCreated();
    } catch (e: any) {
      toast.error(e?.message ?? 'Erro ao criar campo');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Novo campo — {FIELD_TYPE_MAP[type].label}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Nome do campo</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs text-muted-foreground">Descrição (opcional)</label>
            <textarea
              className="h-20 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Preenchimento</div>
            <div className="flex flex-wrap gap-2 text-xs">
              {(['manual', 'property', 'aggregation'] as MappingKind[]).map((k) => {
                const active = mappingKind === k;
                const label =
                  k === 'manual' ? 'Manual' : k === 'property' ? 'Propriedade' : 'Agregação';
                return (
                  <button
                    type="button"
                    key={k}
                    onClick={() => setMappingKind(k)}
                    className={`${active ? 'bg-brand text-brand-foreground font-bold' : 'cursor-pointer bg-accent text-foreground hover:bg-accent/80'} rounded-full px-3 py-1 transition`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

            {mappingKind === 'property' && (
              <div className="space-y-2">
                <label className="text-xs text-muted-foreground">Propriedade do escopo</label>
                <DomainPropertySelect domains={[{ id: domainId, display_name: (domains.find(d=>d.id===domainId)?.display_name ?? 'Escopo'), properties: props }]} value={propId} onChange={setPropId} />
              </div>
            )}

          {mappingKind === 'property' && false && (
            <div className="space-y-2">
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Domínio</label>
                <select
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  value={domainId}
                  onChange={(e) => chooseDomain(e.target.value)}
                >
                  <option value="">Selecione…</option>
                  {domains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.display_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Propriedade</label>
                <select
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm"
                  value={propId}
                  onChange={(e) => setPropId(e.target.value)}
                  disabled={!domainId}
                >
                  <option value="">Selecione…</option>
                  {props.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.display_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {mappingKind === 'aggregation' && (
            <AggregationBuilder
              boardId={boardId}
              onChange={(m, valid, natural) => {
                setAggMap(valid ? m : null);
                setAggNatural(natural);
              }}
            />
          )}

          {type === 'select' && (
            <div className="space-y-2">
              <div className="text-xs text-muted-foreground">Opções</div>
              <div className="flex gap-2">
                <Input
                  placeholder="Adicionar opção"
                  value={newOption}
                  onChange={(e) => setNewOption(e.target.value)}
                />
                <Button
                  onClick={() => {
                    if (newOption.trim()) {
                      setOptions((prev) => [...prev, newOption.trim()]);
                      setNewOption('');
                    }
                  }}
                >
                  Adicionar
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {options.map((opt, idx) => (
                  <span key={idx} className="px-2 py-1 rounded-full bg-accent text-xs">
                    {opt}
                  </span>
                ))}
                {options.length === 0 && (
                  <span className="text-muted-foreground text-sm">Nenhuma opção adicionada</span>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <Button onClick={createField} disabled={!name || (mappingKind === 'property' && (!propId)) || (mappingKind==='aggregation' && !aggMap)}>
              Criar campo
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
