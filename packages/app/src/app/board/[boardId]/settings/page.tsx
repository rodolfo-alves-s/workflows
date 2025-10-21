"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/app-shell';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

type Member = { id: string; user_id: string; role: 'owner' | 'editor' | 'viewer' };

export default function BoardSettingsPage() {
  const params = useParams<{ boardId: string }>();
  const boardId = params.boardId;
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);

  const [openAdd, setOpenAdd] = useState(false);
  const [addUserId, setAddUserId] = useState('');
  const [addRole, setAddRole] = useState<'owner' | 'editor' | 'viewer'>('viewer');

  const [editOpen, setEditOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<'owner' | 'editor' | 'viewer'>('viewer');

  const load = async () => {
    setLoading(true);
    try {
      const list = await api<Member[]>(`/boards/${boardId}/members`);
      setMembers(list as any);
    } catch (e: any) { toast.error(e.message); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [boardId]);

  const onAdd = async () => {
    try {
      await api(`/boards/${boardId}/members`, { method: 'POST', body: JSON.stringify({ userId: addUserId, role: addRole }) });
      toast.success('Membro adicionado');
      setOpenAdd(false); setAddUserId(''); setAddRole('viewer');
      await load();
    } catch (e: any) { toast.error(e.message); }
  };

  const openEdit = (m: Member) => {
    setEditId(m.id); setEditRole(m.role); setEditOpen(true);
  };

  const onSaveRole = async () => {
    if (!editId) return;
    try { await api(`/boards/${boardId}/members/${editId}`, { method: 'PUT', body: JSON.stringify({ role: editRole }) }); toast.success('Permissão atualizada'); setEditOpen(false); await load(); } catch (e: any) { toast.error(e.message); }
  };

  const onRemove = async (id: string) => {
    if (!confirm('Remover este membro?')) return;
    try { await api(`/boards/${boardId}/members/${id}`, { method: 'DELETE' }); toast.success('Membro removido'); await load(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-4">
        <h1 className="accent-text text-2xl font-semibold">Configurações do Quadro</h1>
        <a href={`/board/${boardId}`} className="text-sm text-brand hover:underline">Voltar ao quadro</a>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="accent-text text-lg font-semibold">Membros</div>
          <Button onClick={() => setOpenAdd(true)}>Adicionar membro</Button>
        </div>
        <div className="overflow-x-auto rounded-lg border border-border/60 bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/70 text-left"><tr><th className="p-3">Usuário</th><th className="p-3">Papel</th><th className="p-3">Ações</th></tr></thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} className="border-t border-border/60">
                  <td className="p-3 text-muted-foreground">{m.user_id}</td>
                  <td className="p-3">{m.role}</td>
                  <td className="p-3 flex gap-2">
                    <Button onClick={() => openEdit(m)}>Alterar papel</Button>
                    <Button className="bg-destructive hover:bg-destructive/90" onClick={() => onRemove(m.id)}>Remover</Button>
                  </td>
                </tr>
              ))}
              {members.length === 0 && !loading ? (<tr><td className="p-3 text-muted-foreground" colSpan={3}>Sem membros ainda.</td></tr>) : null}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adicionar membro */}
      <Dialog open={openAdd} onOpenChange={setOpenAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Adicionar membro</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5"><label className="text-xs text-muted-foreground">ID do usuário</label><Input value={addUserId} onChange={(e)=>setAddUserId(e.target.value)} placeholder="Cole o ID do usuário" /></div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Papel</label>
              <select className="h-10 rounded-md border border-border bg-background px-3 text-sm w-full" value={addRole} onChange={(e)=>setAddRole(e.target.value as any)}>
                <option value="viewer">viewer</option>
                <option value="editor">editor</option>
                <option value="owner">owner</option>
              </select>
            </div>
            <div className="pt-2 flex justify-end"><Button onClick={onAdd} disabled={!addUserId}>Adicionar</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Alterar papel */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Alterar papel</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Papel</label>
              <select className="h-10 rounded-md border border-border bg-background px-3 text-sm w-full" value={editRole} onChange={(e)=>setEditRole(e.target.value as any)}>
                <option value="viewer">viewer</option>
                <option value="editor">editor</option>
                <option value="owner">owner</option>
              </select>
            </div>
            <div className="pt-2 flex justify-end"><Button onClick={onSaveRole}>Salvar</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}

