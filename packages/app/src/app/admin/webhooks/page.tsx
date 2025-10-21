"use client";
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

type Webhook = { id: string; displayName: string; targetUrl: string; hasAuthConfig: boolean };

export default function AdminWebhooksPage() {
  const [items, setItems] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Webhook | null>(null);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [token, setToken] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await api<Webhook[]>('/webhooks');
      setItems(data);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const onSave = async () => {
    try {
      const body = { displayName: name, targetUrl: url, authConfig: token ? { type: 'bearer', token } : {} };
      if (edit) {
        await api(`/webhooks/${edit.id}`, { method: 'PUT', body: JSON.stringify(body) });
        toast.success('Webhook updated');
      } else {
        await api('/webhooks', { method: 'POST', body: JSON.stringify(body) });
        toast.success('Webhook created');
      }
      setOpen(false);
      setEdit(null);
      setName(''); setUrl(''); setToken('');
      await load();
    } catch (e: any) { toast.error(e.message); }
  };

  const onDelete = async (id: string) => {
    if (!confirm('Delete webhook?')) return;
    try { await api(`/webhooks/${id}`, { method: 'DELETE' }); toast.success('Deleted'); await load(); } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="accent-text text-2xl font-semibold">Webhooks</h1>
        <Button onClick={() => { setEdit(null); setName(''); setUrl(''); setToken(''); setOpen(true); }}>Novo webhook</Button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left"><tr><th className="p-3">Nome</th><th className="p-3">URL</th><th className="p-3">Autenticação</th><th className="p-3">Ações</th></tr></thead>
          <tbody>
            {items.map((w) => (
              <tr key={w.id} className="border-t border-border">
                <td className="p-3">{w.displayName}</td>
                <td className="p-3 text-muted-foreground truncate max-w-[420px]">{w.targetUrl}</td>
                <td className="p-3">{w.hasAuthConfig ? 'Yes' : 'No'}</td>
                <td className="p-3 flex gap-2">
                  <Button onClick={() => { setEdit(w); setName(w.displayName); setUrl(w.targetUrl); setToken(''); setOpen(true); }}>Editar</Button>
                  <Button className="bg-destructive hover:bg-destructive/90" onClick={() => onDelete(w.id)}>Excluir</Button>
                </td>
              </tr>
            ))}
            {items.length === 0 && !loading ? (<tr><td className="p-3 text-muted-foreground" colSpan={4}>Nenhum webhook</td></tr>) : null}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit ? 'Editar webhook' : 'Novo webhook'}</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5"><label className="text-xs text-muted-foreground">Nome</label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1.5"><label className="text-xs text-muted-foreground">URL de destino</label><Input value={url} onChange={(e) => setUrl(e.target.value)} /></div>
            <div className="space-y-1.5"><label className="text-xs text-muted-foreground">Bearer Token (opcional)</label><Input value={token} onChange={(e) => setToken(e.target.value)} placeholder={edit?.hasAuthConfig ? '••••••' : ''} /></div>
            <div className="pt-2 flex justify-end"><Button onClick={onSave}>{edit ? 'Salvar' : 'Criar'}</Button></div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
