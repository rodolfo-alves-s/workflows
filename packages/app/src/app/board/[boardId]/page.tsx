'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { api } from '@/lib/api';
import { motion, Reorder } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Pencil, Trash2, Plus } from 'lucide-react';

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
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [phaseName, setPhaseName] = useState('');
  const [phaseOrder, setPhaseOrder] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [allUsers, setAllUsers] = useState<Array<{ id: string; email: string; name?: string }>>([]);
  const [members, setMembers] = useState<Array<{ id: string; user_id: string; role: 'owner'|'editor'|'viewer' }>>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [newRole, setNewRole] = useState<'owner'|'editor'|'viewer'>('viewer');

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

  const openCreate = () => {
    setPhaseName('');
    setPhaseOrder(phases.length);
    setCreateOpen(true);
  };

  const openEdit = (ph: Phase) => {
    setSelectedId(ph.id);
    setPhaseName(ph.name);
    setPhaseOrder(ph.order ?? 0);
    setEditOpen(true);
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

  const createPhase = async () => {
    try {
      await api(`/boards/${boardId}/phases`, {
        method: 'POST',
        body: JSON.stringify({ name: phaseName, order: Number(phaseOrder) }),
      });
      toast.success('Fase criada');
      setCreateOpen(false);
      await reloadPhases();
    } catch (e: any) {
      toast.error(e.message);
    }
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
  const openSettings = async () => {
    setSettingsOpen(true);
    try {
      const users = await api<Array<{ id: string; email: string; name?: string }>>('/users');
      setAllUsers(users);
      const mem = await api<Array<{ id: string; user_id: string; role: 'owner'|'editor'|'viewer' }>>(`/boards/${boardId}/members`);
      setMembers(mem as any);
    } catch (e:any) { toast.error(e.message); }
  };

  const addMembers = async () => {
    try {
      await Promise.all(selectedUserIds.map(uid => api(`/boards/${boardId}/members`, { method: 'POST', body: JSON.stringify({ userId: uid, role: newRole }) })));
      toast.success('Membros adicionados');
      setSelectedUserIds([]);
      const mem = await api<Array<{ id: string; user_id: string; role: 'owner'|'editor'|'viewer' }>>(`/boards/${boardId}/members`);
      setMembers(mem as any);
    } catch (e:any) { toast.error(e.message); }
  };

  const changeRole = async (membershipId: string, role: 'owner'|'editor'|'viewer') => {
    try { await api(`/boards/${boardId}/members/${membershipId}`, { method: 'PUT', body: JSON.stringify({ role }) }); toast.success('Papel atualizado'); const mem = await api<Array<{ id: string; user_id: string; role: 'owner'|'editor'|'viewer' }>>(`/boards/${boardId}/members`); setMembers(mem as any);} catch(e:any){ toast.error(e.message);} }

  const removeMember = async (membershipId: string) => {
    if (!confirm('Remover este membro do quadro?')) return;
    try { await api(`/boards/${boardId}/members/${membershipId}`, { method: 'DELETE' }); const mem = await api<Array<{ id: string; user_id: string; role: 'owner'|'editor'|'viewer' }>>(`/boards/${boardId}/members`); setMembers(mem as any); toast.success('Membro removido'); } catch(e:any){ toast.error(e.message);} }

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <h1 className="accent-text text-2xl font-semibold">{board?.name ?? 'Quadro'}</h1>
        <button onClick={openSettings} className="text-sm text-brand hover:underline">Configurações</button>
      </div>
      <div className="overflow-x-auto">
        {phases.length === 0 && !loading ? (
          <div className="text-sm text-muted-foreground w-full mb-4">
            Nenhuma fase. Crie fases para este quadro.
          </div>
        ) : null}

        <Reorder.Group axis="x" values={phases} onReorder={setPhases} className="flex gap-4 min-w-max pr-4">
          {phases.map((ph, i) => (
            <Reorder.Item value={ph} key={ph.id} className="w-72 shrink-0 rounded-xl border border-border/60 bg-card">
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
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
      <OrderPersister boardId={boardId as string} phases={phases} originalOrder={originalOrder} onPersisted={setOriginalOrder} />

      {/* Modal Criar */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova fase</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Nome</label>
              <Input value={phaseName} onChange={(e) => setPhaseName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Ordem</label>
              <Input
                type="number"
                value={phaseOrder}
                onChange={(e) => setPhaseOrder(Number(e.target.value))}
              />
            </div>
            <div className="pt-2 flex justify-end">
              <Button onClick={createPhase} disabled={!phaseName}>
                Criar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Configurações (Membros) */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>Membros do quadro</DialogTitle></DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <div className="text-sm font-medium mb-2">Adicionar membros</div>
              <div className="border border-border/60 rounded-lg p-3 space-y-3 bg-card">
                <div className="max-h-48 overflow-auto space-y-1">
                  {allUsers.map(u => (
                    <label key={u.id} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="accent-[var(--brand)]" checked={selectedUserIds.includes(u.id)} onChange={(e)=>{
                        setSelectedUserIds(prev => e.target.checked ? [...prev, u.id] : prev.filter(x=>x!==u.id));
                      }} />
                      <span>{u.name ?? 'Sem nome'} — <span className="text-muted-foreground">{u.email}</span></span>
                    </label>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs text-muted-foreground">Papel</label>
                  <select className="h-10 rounded-md border border-border bg-background px-3 text-sm w-full" value={newRole} onChange={(e)=>setNewRole(e.target.value as any)}>
                    <option value="viewer">viewer</option>
                    <option value="editor">editor</option>
                    <option value="owner">owner</option>
                  </select>
                </div>
                <div className="pt-2 flex justify-end"><Button onClick={addMembers} disabled={selectedUserIds.length===0}>Adicionar</Button></div>
              </div>
            </div>
            <div>
              <div className="text-sm font-medium mb-2">Membros atuais</div>
              <div className="overflow-x-auto rounded-lg border border-border/60 bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-muted/70 text-left"><tr><th className="p-3">Usuário</th><th className="p-3">Papel</th><th className="p-3">Ações</th></tr></thead>
                  <tbody>
                    {members.map(m => {
                      const u = allUsers.find(x=>x.id===m.user_id);
                      return (
                        <tr key={m.id} className="border-t border-border/60">
                          <td className="p-3"><div className="font-medium">{u?.name ?? 'Sem nome'}</div><div className="text-xs text-muted-foreground">{u?.email ?? m.user_id}</div></td>
                          <td className="p-3">
                            <select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={m.role} onChange={(e)=>changeRole(m.id, e.target.value as any)}>
                              <option value="viewer">viewer</option>
                              <option value="editor">editor</option>
                              <option value="owner">owner</option>
                            </select>
                          </td>
                          <td className="p-3 text-right"><Button className="bg-destructive hover:bg-destructive/90" onClick={()=>removeMember(m.id)}>Remover</Button></td>
                        </tr>
                      );
                    })}
                    {members.length===0 ? (<tr><td className="p-3 text-muted-foreground" colSpan={3}>Sem membros ainda.</td></tr>) : null}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Editar */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar fase</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Nome</label>
              <Input value={phaseName} onChange={(e) => setPhaseName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Ordem</label>
              <Input
                type="number"
                value={phaseOrder}
                onChange={(e) => setPhaseOrder(Number(e.target.value))}
              />
            </div>
            <div className="pt-2 flex justify-end">
              <Button onClick={savePhase} disabled={!phaseName}>
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Remover */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover fase</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              Tem certeza que deseja remover esta fase? Essa ação não pode ser desfeita. Se houver
              cards associados, eles poderão ficar órfãos ou precisarão ser movidos.
            </p>
            <div className="pt-2 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
                Cancelar
              </Button>
              <Button className="bg-destructive hover:bg-destructive/90" onClick={removePhase}>
                Remover
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

function OrderPersister({ boardId, phases, originalOrder, onPersisted }: { boardId: string; phases: Phase[]; originalOrder: string[]; onPersisted: (ids: string[]) => void }) {
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const current = phases.map((p) => p.id);
    if (saving) return; // avoid loops
    if (current.join(',') === originalOrder.join(',')) return;
    (async () => {
      setSaving(true);
      try {
        await Promise.all(
          phases.map((p, idx) => api(`/boards/${boardId}/phases/${p.id}`, { method: 'PUT', body: JSON.stringify({ order: idx }) }))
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
