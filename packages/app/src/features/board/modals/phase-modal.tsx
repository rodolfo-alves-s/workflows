'use client';
import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { FIELD_TYPES, FieldKind, FIELD_TYPE_MAP } from '@/lib/field-types';
import { api } from '@/lib/api';
import { FieldCreateModal } from '@/features/board';
import { FieldsPreview } from '@/features/board/components/fields-preview';
import { Phase, BoardFieldOption, BoardFieldPreview } from '@/features/board/types';

export function PhaseModal(props: {
  boardId: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  mode: 'create' | 'edit';
  phase: Phase | null;
  onChanged: () => void;
}) {
  const { boardId, open, onOpenChange, mode, phase, onChanged } = props;
  const [tab, setTab] = useState<'campos' | 'mov'>('campos');
  const [name, setName] = useState('');
  const [order, setOrder] = useState<number>(0);
  const [currentPhase, setCurrentPhase] = useState<Phase | null>(phase);
  const [phaseFields, setPhaseFields] = useState<BoardFieldPreview[]>([]);
  const [fieldModalOpen, setFieldModalOpen] = useState(false);
  const [fieldType, setFieldType] = useState<FieldKind>('text');
  const [lastPersistedOrder, setLastPersistedOrder] = useState<string[]>([]);

  useEffect(() => {
    setCurrentPhase(phase);
    if (phase) {
      setName(phase.name);
      setOrder(phase.order ?? 0);
      setTab('campos');
      loadPhaseFields(phase.id);
    } else {
      setName('');
      setOrder(0);
      setPhaseFields([]);
      setTab('mov');
    }
  }, [phase, open]);

  const loadPhaseFields = async (phaseId: string) => {
    try {
      const fields = await api<
        Array<{
          id: string;
          display_name: string;
          data_type: string;
          visible_in_all_phases: boolean;
          config_json?: { description?: string };
        }>
      >(`/boards/${boardId}/fields`);
      const visible: BoardFieldPreview[] = [];
      for (const f of fields) {
        if (f.visible_in_all_phases) {
          const entry: BoardFieldPreview = {
            id: f.id,
            display_name: f.display_name,
            data_type: f.data_type,
            description: f.config_json?.description,
          };
          if (f.data_type === 'select')
            entry.options = await api<BoardFieldOption[]>(
              `/boards/${boardId}/fields/${f.id}/options`,
            ).catch(() => []);
          visible.push(entry);
        } else {
          const vis = await api<Array<{ id: string; phase_id: string }>>(
            `/boards/${boardId}/fields/${f.id}/visibility`,
          ).catch(() => []);
          if (vis.some((v) => v.phase_id === phaseId)) {
            const entry: BoardFieldPreview = {
              id: f.id,
              display_name: f.display_name,
              data_type: f.data_type,
              description: f.config_json?.description,
            };
            if (f.data_type === 'select')
              entry.options = await api<BoardFieldOption[]>(
                `/boards/${boardId}/fields/${f.id}/options`,
              ).catch(() => []);
            visible.push(entry);
          }
        }
      }
      setPhaseFields(visible);
      setLastPersistedOrder(visible.map((v) => v.id));
    } catch {}
  };

  const savePhase = async () => {
    try {
      if (mode === 'create') {
        const created = await api<Phase>(`/boards/${boardId}/phases`, {
          method: 'POST',
          body: JSON.stringify({ name, order }),
        });
        setCurrentPhase(created);
        toast.success('Fase criada');
        onChanged();
        setTab('campos');
      } else if (currentPhase) {
        await api(`/boards/${boardId}/phases/${currentPhase.id}`, {
          method: 'PUT',
          body: JSON.stringify({ name, order }),
        });
        toast.success('Fase atualizada');
        onChanged();
      }
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const openField = (t: FieldKind) => {
    setFieldType(t);
    setFieldModalOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[90vw] w-[90vw] h-[90vh] flex flex-col">
          <DialogHeader className="h-8">
            <DialogTitle>{mode === 'create' ? 'Criar fase' : 'Editar fase'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2 border-b border-border/60">
              <button
                className={`px-3 py-2 text-sm ${tab === 'campos' ? 'border-b-2 border-brand text-foreground' : 'text-muted-foreground'}`}
                onClick={() => setTab('campos')}
              >
                Campos
              </button>
              <button
                className={`px-3 py-2 text-sm ${tab === 'mov' ? 'border-b-2 border-brand text-foreground' : 'text-muted-foreground'}`}
                onClick={() => setTab('mov')}
              >
                Movimentação
              </button>
            </div>
            {tab === 'mov' ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Nome</label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Ordem</label>
                  <Input
                    type="number"
                    value={order}
                    onChange={(e) => setOrder(Number(e.target.value))}
                  />
                </div>
                <div className="pt-2 flex justify-end">
                  <Button onClick={savePhase} disabled={!name}>
                    {mode === 'create' ? 'Criar fase' : 'Salvar'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-[220px_1fr] gap-4 min-h-[320px]">
                <div className="rounded-lg border border-border/60 bg-card p-2 space-y-2">
                  <div className="text-xs text-muted-foreground px-2">Tipos de campo</div>
                  {FIELD_TYPES.map((t) => (
                    <button
                      key={t.type}
                      onClick={() => openField(t.type)}
                      className="cursor-pointer w-full text-left px-3 py-2 rounded-md bg-accent hover:bg-accent/80 text-sm flex items-center gap-2"
                    >
                      <t.Icon className="h-4 w-4 text-muted-foreground" />{' '}
                      <span className="-mt-0.5">{t.label}</span>
                    </button>
                  ))}
                </div>
                <div className="rounded-lg border border-dashed border-border/60 bg-card/40 p-4">
                  <div className="text-sm font-medium mb-2">Pré-visualização</div>
                  {phaseFields.length === 0 ? (
                    <div className="text-sm text-muted-foreground">
                      Nenhum campo nesta fase. Escolha um tipo na esquerda para criar.
                    </div>
                  ) : (
                    <FieldsPreview items={phaseFields} onReorder={(next) => setPhaseFields(next)} />
                  )}
                </div>
              </div>
            )}
          </div>

          <FieldCreateModal
            open={fieldModalOpen}
            onOpenChange={setFieldModalOpen}
            boardId={boardId}
            phaseId={currentPhase?.id ?? ''}
            type={fieldType}
            onCreated={async () => {
              if (currentPhase) await loadPhaseFields(currentPhase.id);
            }}
          />
        </DialogContent>
      </Dialog>
      <OrderPersist
        boardId={boardId}
        items={phaseFields}
        last={lastPersistedOrder}
        onPersisted={setLastPersistedOrder}
      />
    </>
  );
}

function OrderPersist({
  boardId,
  items,
  last,
  onPersisted,
}: {
  boardId: string;
  items: BoardFieldPreview[];
  last: string[];
  onPersisted: (ids: string[]) => void;
}) {
  const ids = items.map((i) => i.id);
  useEffect(() => {
    const diff = ids.join(',') !== last.join(',');
    if (!diff) return;
    (async () => {
      try {
        await Promise.all(
          items.map((f, idx) =>
            api(`/boards/${boardId}/fields/${f.id}`, {
              method: 'PUT',
              body: JSON.stringify({ order: idx }),
            }),
          ),
        );
        onPersisted(ids);
      } catch {
        /* ignore */
      }
    })();
  }, [ids.join(',')]);
  return null;
}
