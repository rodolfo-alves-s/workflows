'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { api } from '@/lib/api';
import { motion, Reorder } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { PhaseModal } from '@/components/phase-modal';
import { BoardMembersModal } from '@/components/board-members-modal';
import { ConfirmDialog } from '@/components/confirm-dialog';

type Phase = { id: string; name: string; order: number };
type Board = { id: string; name: string };

export default function BoardViewPage() {
  const params = useParams<{ boardId: string }>();
  const boardId = params.boardId;
  const [board, setBoard] = useState<Board | null>(null);
  const [phases, setPhases] = useState<Phase[]>([]);
  const [originalOrder, setOriginalOrder] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals & form state
  
  
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [phaseName, setPhaseName] = useState('');
  const [phaseOrder, setPhaseOrder] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<Array<{ id: string; email: string; name?: string }>>([]);
  const [members, setMembers] = useState<
    Array<{ id: string; user_id: string; role: 'owner' | 'editor' | 'viewer' }>
  >([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [newRole, setNewRole] = useState<'owner' | 'editor' | 'viewer'>('viewer');
  // Fields builder state
  const [phaseModalOpen, setPhaseModalOpen] = useState(false);
  const [phaseModalMode, setPhaseModalMode] = useState<'create' | 'edit'>('edit');

  useEffect(() => {
    (async () => {
      try {
        const b = await api<Board>(`/boards/${boardId}`);
        setBoard(b);
        const p = await api<Phase[]>(`/boards/${boardId}/phases`);
        const sorted = (p as any).sort((a: Phase, b: Phase) => (a.order ?? 0) - (b.order ?? 0));
        setPhases(sorted);
        setOriginalOrder(sorted.map((x: Phase) => x.id));
      } finally {
        setLoading(false);
      }
    })();
  }, [boardId]);

  const openCreate = () => { setPhaseModalMode('create'); setPhaseModalOpen(true); setPhaseName(''); setPhaseOrder(phases.length); };

  const openEdit = (ph: Phase) => {
    setSelectedId(ph.id);
    setPhaseName(ph.name);
    setPhaseOrder(ph.order ?? 0);
    setPhaseModalMode('edit');
    setPhaseModalOpen(true);
  };

  const openDelete = (ph: Phase) => {
    setSelectedId(ph.id);
    setDeleteOpen(true);
  };

  const reloadPhases = async () => {
    const p = await api<Phase[]>(`/boards/${boardId}/phases`);
    const sorted = (p as any).sort((a: Phase, b: Phase) => (a.order ?? 0) - (b.order ?? 0));
    setPhases(sorted);
    setOriginalOrder(sorted.map((x: Phase) => x.id));
  };

  

  const savePhase = async () => {
    if (!selectedId) return;
    try {
      await api(`/boards/${boardId}/phases/${selectedId}`, {
        method: 'PUT',
        body: JSON.stringify({ name: phaseName, order: Number(phaseOrder) }),
      });
      toast.success('Fase atualizada');
      setEditOpen(false);
      await reloadPhases();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const removePhase = async () => {
    if (!selectedId) return;
    try {
      await api(`/boards/${boardId}/phases/${selectedId}`, { method: 'DELETE' });
      toast.success('Fase removida');
      setDeleteOpen(false);
      await reloadPhases();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // Settings modal helpers
  const openSettings = async () => { setSettingsOpen(true); };

  const addMembers = async () => {
    try {
      await Promise.all(
        selectedUserIds.map((uid) =>
          api(`/boards/${boardId}/members`, {
            method: 'POST',
            body: JSON.stringify({ userId: uid, role: newRole }),
          }),
        ),
      );
      toast.success('Membros adicionados');
      setSelectedUserIds([]);
      const mem = await api<
        Array<{ id: string; user_id: string; role: 'owner' | 'editor' | 'viewer' }>
      >(`/boards/${boardId}/members`);
      setMembers(mem as any);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const changeRole = async (membershipId: string, role: 'owner' | 'editor' | 'viewer') => {
    try {
      await api(`/boards/${boardId}/members/${membershipId}`, {
        method: 'PUT',
        body: JSON.stringify({ role }),
      });
      toast.success('Papel atualizado');
      const mem = await api<
        Array<{ id: string; user_id: string; role: 'owner' | 'editor' | 'viewer' }>
      >(`/boards/${boardId}/members`);
      setMembers(mem as any);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const removeMember = async (membershipId: string) => {
    if (!confirm('Remover este membro do quadro?')) return;
    try {
      await api(`/boards/${boardId}/members/${membershipId}`, { method: 'DELETE' });
      const mem = await api<
        Array<{ id: string; user_id: string; role: 'owner' | 'editor' | 'viewer' }>
      >(`/boards/${boardId}/members`);
      setMembers(mem as any);
      toast.success('Membro removido');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <h1 className="accent-text text-2xl font-semibold">{board?.name ?? 'Quadro'}</h1>
        <button onClick={openSettings} className="text-sm text-brand hover:underline">
          Configurações
        </button>
      </div>
      <div className="overflow-x-auto">
        {phases.length === 0 && !loading ? (
          <div className="text-sm text-muted-foreground w-full mb-4">
            Nenhuma fase. Crie fases para este quadro.
          </div>
        ) : null}

        <Reorder.Group
          axis="x"
          values={phases}
          onReorder={setPhases}
          className="flex gap-4 min-w-max pr-4"
        >
          {phases.map((ph, i) => (
            <Reorder.Item
              value={ph}
              key={ph.id}
              className="w-72 shrink-0 rounded-xl border border-border/60 bg-card"
            >
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="px-3 py-2 border-b border-border/60 flex items-center justify-between cursor-grab active:cursor-grabbing select-none">
                  <div className="accent-text text-sm font-semibold">{ph.name}</div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => openEdit(ph)}
                      aria-label="Editar fase"
                      className="h-7 w-7 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => openDelete(ph)}
                      aria-label="Remover fase"
                      className="h-7 w-7 text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="p-3 text-xs text-muted-foreground">Sem cards ainda.</div>
              </motion.div>
            </Reorder.Item>
          ))}

          {/* Fase mock para criação */}
          <motion.button
            onClick={openCreate}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: phases.length * 0.05 }}
            className="w-72 shrink-0 rounded-xl border border-dashed border-border bg-accent/40 hover:bg-accent p-4 text-center flex items-center justify-center text-sm text-muted-foreground cursor-pointer"
          >
            <Plus className="h-4 w-4 mr-2" /> Nova fase
          </motion.button>
        </Reorder.Group>
      </div>

      {/* Persistir reordenação */}
      <OrderPersister
        boardId={boardId as string}
        phases={phases}
        originalOrder={originalOrder}
        onPersisted={setOriginalOrder}
      />

      {/* Modal Criar */}
      

      {/* Phase create/edit modal (refactor) */}
      <PhaseModal
        boardId={boardId as string}
        open={phaseModalOpen}
        onOpenChange={setPhaseModalOpen}
        mode={phaseModalMode}
        phase={
          phaseModalMode === 'edit' && selectedId
            ? { id: selectedId, name: phaseName, order: phaseOrder }
            : null
        }
        onChanged={reloadPhases}
      />

      {/* Modal Configurações (Membros) */}
      <BoardMembersModal boardId={boardId as string} open={settingsOpen} onOpenChange={setSettingsOpen} />

      {/* Modal Remover */}
      <ConfirmDialog open={deleteOpen} onOpenChange={setDeleteOpen} title="Remover fase" description="Tem certeza que deseja remover esta fase? Essa ação não pode ser desfeita." onConfirm={removePhase} />
    </AppShell>
  );
}

function OrderPersister({
  boardId,
  phases,
  originalOrder,
  onPersisted,
}: {
  boardId: string;
  phases: Phase[];
  originalOrder: string[];
  onPersisted: (ids: string[]) => void;
}) {
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const current = phases.map((p) => p.id);
    if (saving) return; // avoid loops
    if (current.join(',') === originalOrder.join(',')) return;
    (async () => {
      setSaving(true);
      try {
        await Promise.all(
          phases.map((p, idx) =>
            api(`/boards/${boardId}/phases/${p.id}`, {
              method: 'PUT',
              body: JSON.stringify({ order: idx }),
            }),
          ),
        );
        onPersisted(current);
      } catch {
        // ignore toast here to avoid noise; UI order will revert on next reload if needed
      } finally {
        setSaving(false);
      }
    })();
  }, [phases]);
  return null;
}
