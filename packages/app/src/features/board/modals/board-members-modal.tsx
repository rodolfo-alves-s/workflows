"use client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMemo, useState } from 'react';
import { useBoardMembers } from '../hooks/use-board-members';

export function BoardMembersModal({ boardId, open, onOpenChange }: { boardId: string; open: boolean; onOpenChange: (v:boolean)=>void }){
  const { users, members, addMembers, changeRole, removeMember } = useBoardMembers(boardId);
  const [selected, setSelected] = useState<string[]>([]);
  const [role, setRole] = useState<'owner'|'editor'|'viewer'>('viewer');
  const [filter, setFilter] = useState('');
  const filtered = useMemo(()=> users.filter(u=> (u.email?.toLowerCase()?.includes(filter.toLowerCase()) || (u.name??'').toLowerCase().includes(filter.toLowerCase()))), [users, filter]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>Membros do quadro</DialogTitle></DialogHeader>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="text-sm font-medium mb-2">Adicionar membros</div>
            <div className="border border-border/60 rounded-lg p-3 space-y-3 bg-card">
              <Input placeholder="Buscar por nome ou e-mail" value={filter} onChange={(e)=>setFilter(e.target.value)} />
              <div className="max-h-48 overflow-auto space-y-1">
                {filtered.map(u => (
                  <label key={u.id} className="flex items-center gap-2 text-sm">
                    <input type="checkbox" className="accent-[var(--brand)]" checked={selected.includes(u.id)} onChange={(e)=> setSelected(prev=> e.target.checked ? [...prev, u.id] : prev.filter(x=>x!==u.id))} />
                    <span>{u.name ?? 'Sem nome'} — <span className="text-muted-foreground">{u.email}</span></span>
                  </label>
                ))}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">Papel</label>
                <select className="h-10 rounded-md border border-border bg-background px-3 text-sm w-full" value={role} onChange={(e)=>setRole(e.target.value as any)}>
                  <option value="viewer">viewer</option>
                  <option value="editor">editor</option>
                  <option value="owner">owner</option>
                </select>
              </div>
              <div className="pt-2 flex justify-end"><Button onClick={()=>addMembers(selected, role)} disabled={selected.length===0}>Adicionar</Button></div>
            </div>
          </div>
          <div>
            <div className="text-sm font-medium mb-2">Membros atuais</div>
            <div className="overflow-x-auto rounded-lg border border-border/60 bg-card">
              <table className="w-full text-sm">
                <thead className="bg-muted/70 text-left"><tr><th className="p-3">Usuário</th><th className="p-3">Papel</th><th className="p-3">Ações</th></tr></thead>
                <tbody>
                  {members.map(m=>{ const u = users.find(x=>x.id===m.user_id); return (
                    <tr key={m.id} className="border-t border-border/60">
                      <td className="p-3"><div className="font-medium">{u?.name ?? 'Sem nome'}</div><div className="text-xs text-muted-foreground">{u?.email ?? m.user_id}</div></td>
                      <td className="p-3"><select className="h-9 rounded-md border border-border bg-background px-2 text-sm" value={m.role} onChange={(e)=>changeRole(m.id, e.target.value as any)}><option value="viewer">viewer</option><option value="editor">editor</option><option value="owner">owner</option></select></td>
                      <td className="p-3 text-right"><Button className="bg-destructive hover:bg-destructive/90" onClick={()=>removeMember(m.id)}>Remover</Button></td>
                    </tr>
                  );})}
                  {members.length===0 && (<tr><td className="p-3 text-muted-foreground" colSpan={3}>Sem membros ainda.</td></tr>)}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

