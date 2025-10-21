"use client";
import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { motion } from 'framer-motion';
import { api } from '@/lib/api';
import { toast } from 'sonner';

type Board = { id: string; name: string; scope_domain_id: string };
type Domain = { id: string; display_name: string };

export default function BoardsPage() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [domainId, setDomainId] = useState('');

  const load = async () => {
    try {
      const list = await api<Board[]>('/boards');
      setBoards(list);
      const d = await api<Domain[]>('/domains');
      setDomains(d.map((x) => ({ id: x.id, display_name: x.display_name })) as any);
    } catch (e: any) {
      toast.error(e.message);
    }
  };
  useEffect(() => { load(); }, []);

  const onCreate = async () => {
    try {
      await api('/boards', { method: 'POST', body: JSON.stringify({ name, scopeDomainId: domainId }) });
      setOpen(false); setName(''); setDomainId('');
      toast.success('Board created');
      await load();
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <AppShell>
      <div className="flex items-center justify-between">
        <h1 className="accent-text text-2xl font-semibold">Quadros</h1>
        <Button onClick={() => setOpen(true)}>Novo quadro</Button>
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {boards.map((b, i) => (
          <motion.div key={b.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} className="rounded-xl border border-border/60 bg-card p-4 shadow-sm">
            <div className="accent-text text-lg font-semibold">{b.name}</div>
            <div className="text-xs text-muted-foreground mt-1">Domínio: {b.scope_domain_id.slice(0, 8)}</div>
          </motion.div>
        ))}
        {boards.length === 0 ? (
          <div className="text-muted-foreground text-sm">Nenhum quadro ainda. Crie um.</div>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Criar quadro</DialogTitle></DialogHeader>
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Nome</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Domínio de escopo</label>
              <select className="h-10 rounded-md border border-border bg-background px-3 text-sm w-full" value={domainId} onChange={(e) => setDomainId(e.target.value)}>
                <option value="">Select domain…</option>
                {domains.map((d) => (
                  <option key={d.id} value={d.id}>{d.display_name}</option>
                ))}
              </select>
            </div>
            <div className="pt-2 flex justify-end"><Button onClick={onCreate} disabled={!name || !domainId}>Criar</Button></div>
          </motion.div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
