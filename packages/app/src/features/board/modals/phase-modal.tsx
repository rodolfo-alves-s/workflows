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
import { AvailableFields } from '@/features/board/components/available-fields';
import { ManageVisibilityModal } from '@/features/board/modals/manage-visibility-modal';
import { FieldRemoveModal } from '@/features/board/modals/field-remove-modal';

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
  const [allFields, setAllFields] = useState<BoardFieldPreview[]>([]);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageFieldId, setManageFieldId] = useState<string | null>(null);
  const [allPhases, setAllPhases] = useState<Phase[]>([]);
  const [manageSelected, setManageSelected] = useState<string[]>([]);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [removeField, setRemoveField] = useState<{ id: string; visibilityId?: string } | null>(null);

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
      const all: BoardFieldPreview[] = [];
      for (const f of fields) {
        all.push({ id: f.id, display_name: f.display_name, data_type: f.data_type, description: f.config_json?.description, visibleInAllPhases: f.visible_in_all_phases });
      }
      for (const f of fields) {
        if (f.visible_in_all_phases) {
          const entry: BoardFieldPreview = {
            id: f.id,
            display_name: f.display_name,
            data_type: f.data_type,
            description: f.config_json?.description,
            visibleInAllPhases: true,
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
              visibleInAllPhases: false,
              visibilityId: vis.find(v=>v.phase_id===phaseId)?.id,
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
      setAllFields(all);
      setAllPhases(await api<Phase[]>(`/boards/${boardId}/phases`) as any);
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
              <div className="grid grid-cols-[220px_1fr_320px] gap-4 items-start min-h-[320px] h-[calc(90vh-8rem)]">
              <div className="rounded-lg border border-border/60 bg-card p-2 space-y-2 h-full overflow-auto">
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
                <div className="rounded-lg border border-dashed border-border/60 bg-card/40 p-4 h-full overflow-auto">
                <div className="text-sm font-medium mb-2">Pré-visualização</div>
                {phaseFields.length === 0 ? (
                  <div className="text-sm text-muted-foreground">
                    Nenhum campo nesta fase. Escolha um tipo na esquerda para criar.
                  </div>
                ) : (
                    <div onDragOver={(e)=>e.preventDefault()} onDrop={async (e)=>{ e.preventDefault(); const id=e.dataTransfer.getData('text/plain'); if(id){ await api(`/boards/${boardId}/fields/${id}/visibility/${currentPhase?.id}`, { method:'POST' }); await loadPhaseFields(currentPhase!.id);} }}>
                      <FieldsPreview
                        items={phaseFields}
                        onReorder={(next) => setPhaseFields(next)}
                        onRemove={async (id)=>{
                          const f = phaseFields.find(x=>x.id===id);
                          if(!f || !currentPhase) return;
                          try {
                            // Se o campo está marcado como "todas as fases",
                            // interpretamos Remover como: retirar SOMENTE desta fase.
                            // Para isso, desmarcamos o flag global e criamos visibilidade
                            // específica para todas as outras fases.
                            if (f.visibleInAllPhases) {
                              await api(`/boards/${boardId}/fields/${id}`, { method:'PUT', body: JSON.stringify({ visibleInAllPhases: false }) });
                              // cria vínculos para todas as fases, exceto a atual
                              const phasesToKeep = allPhases.filter(p=>p.id !== currentPhase.id);
                              for (const p of phasesToKeep) {
                                await api(`/boards/${boardId}/fields/${id}/visibility/${p.id}`, { method:'POST' }).catch(()=>{});
                              }
                              await loadPhaseFields(currentPhase.id);
                              return;
                            }

                            const vis = await api<Array<{ id:string; phase_id:string }>>(`/boards/${boardId}/fields/${id}/visibility`).catch(()=>[]);
                            const currentVis = vis.find(v=>v.phase_id === currentPhase.id);

                            if (vis.length > 1) {
                              // Em múltiplas fases: remover só desta fase
                              if (currentVis) {
                                await api(`/boards/${boardId}/fields/${id}/visibility/${currentVis.id}`, { method:'DELETE' });
                                await loadPhaseFields(currentPhase.id);
                              }
                              return;
                            }

                            // Única fase: confirmar excluir campo ou remover desta fase
                            setRemoveField({ id, visibilityId: currentVis?.id ?? f.visibilityId });
                            setRemoveOpen(true);
                          } catch {
                            // fallback: tentar pelo visibilityId obtido no carregamento (caso de múltiplas fases)
                            if(f.visibilityId){ await api(`/boards/${boardId}/fields/${id}/visibility/${f.visibilityId}`, { method:'DELETE' }); await loadPhaseFields(currentPhase.id); }
                          }
                        }}
                        onToggleAll={async (id, next)=>{ await api(`/boards/${boardId}/fields/${id}`, { method:'PUT', body: JSON.stringify({ visibleInAllPhases: next }) }); await loadPhaseFields(currentPhase!.id); }}
                        onManage={async (id)=>{
                          setManageFieldId(id);
                          // Precarrega visibilidades do campo para pré-selecionar
                          try {
                            const field = phaseFields.find(f=>f.id===id);
                            if (field?.visibleInAllPhases) {
                              setManageSelected(allPhases.map(p=>p.id));
                            } else {
                              const vis = await api<Array<{ id: string; phase_id: string }>>(`/boards/${boardId}/fields/${id}/visibility`).catch(()=>[]);
                              setManageSelected(vis.map(v=>v.phase_id));
                            }
                          } catch { setManageSelected([]); }
                          setManageOpen(true);
                        } }
                      />
                    </div>
                )}
              </div>
              {/* Available fields column (right) */}
              <div className="rounded-lg h-full overflow-auto">
                <div className="text-sm font-medium mb-2">Campos disponíveis</div>
                <AvailableFields
                  items={allFields.filter(f=> !phaseFields.some(p=>p.id===f.id) && !f.visibleInAllPhases)}
                  onAdd={async (id)=>{ await api(`/boards/${boardId}/fields/${id}/visibility/${currentPhase?.id}`, { method:'POST' }); await loadPhaseFields(currentPhase!.id);} }
                />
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
    <ManageVisibilityModal
      open={manageOpen}
      onOpenChange={setManageOpen}
      phases={allPhases}
      selectedPhaseIds={manageSelected}
      onSave={async (ids)=>{
        if(!manageFieldId) return;
        const current = await api<Array<{id:string; phase_id:string}>>(`/boards/${boardId}/fields/${manageFieldId}/visibility`).catch(()=>[]);
        const curIds = new Set(current.map(v=>v.phase_id));
        const target = new Set(ids);
        // adds
        for(const pid of ids){ if(!curIds.has(pid)){ await api(`/boards/${boardId}/fields/${manageFieldId}/visibility/${pid}`, { method:'POST' }); } }
        // deletes
        for(const v of current){ if(!target.has(v.phase_id)){ await api(`/boards/${boardId}/fields/${manageFieldId}/visibility/${v.id}`, { method:'DELETE' }); } }
        if(currentPhase) await loadPhaseFields(currentPhase.id);
      }}
    />
    <FieldRemoveModal
      open={removeOpen}
      onOpenChange={setRemoveOpen}
      onDeleteField={async ()=>{ if(!removeField) return; await api(`/boards/${boardId}/fields/${removeField.id}`, { method:'DELETE' }); if(currentPhase) await loadPhaseFields(currentPhase.id); setRemoveOpen(false); setRemoveField(null); }}
      onRemoveFromPhase={async ()=>{ if(!removeField?.visibilityId) return; await api(`/boards/${boardId}/fields/${removeField.id}/visibility/${removeField.visibilityId}`, { method:'DELETE' }); if(currentPhase) await loadPhaseFields(currentPhase.id); setRemoveOpen(false); setRemoveField(null); }}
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
