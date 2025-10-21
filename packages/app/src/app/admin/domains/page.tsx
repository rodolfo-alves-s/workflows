"use client";
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';

type Domain = { id: string; tenant_id: string; display_name: string; data_name: string; created_at: string };
type Property = { id: string; domain_id: string; display_name: string; data_name: string; data_type: string };

export default function AdminDomainsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Domain | null>(null);
  const [name, setName] = useState('');
  const [key, setKey] = useState('');

  const [propOpen, setPropOpen] = useState(false);
  const [selected, setSelected] = useState<Domain | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [pName, setPName] = useState('');
  const [pKey, setPKey] = useState('');
  const [pType, setPType] = useState('string');

  const resetForm = () => {
    setEdit(null);
    setName('');
    setKey('');
  };

  const load = async () => {
    setLoading(true);
    try {
      const data = await api<Domain[]>('/domains');
      setDomains(data);
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const onSave = async () => {
    try {
      if (edit) {
        await api(`/domains/${edit.id}`, { method: 'PUT', body: JSON.stringify({ displayName: name, dataName: key }) });
        toast.success('Domain updated');
      } else {
        await api(`/domains`, { method: 'POST', body: JSON.stringify({ displayName: name, dataName: key }) });
        toast.success('Domain created');
      }
      setOpen(false);
      resetForm();
      await load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const onDelete = async (id: string) => {
    if (!confirm('Delete domain?')) return;
    try {
      await api(`/domains/${id}`, { method: 'DELETE' });
      toast.success('Domain deleted');
      await load();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const openProps = async (d: Domain) => {
    setSelected(d);
    setPropOpen(true);
    try {
      const list = await api<Property[]>(`/domains/${d.id}/properties`);
      setProperties(list);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const saveProp = async () => {
    if (!selected) return;
    try {
      await api(`/domains/${selected.id}/properties`, {
        method: 'POST',
        body: JSON.stringify({ displayName: pName, dataName: pKey, dataType: pType }),
      });
      const list = await api<Property[]>(`/domains/${selected.id}/properties`);
      setProperties(list);
      setPName('');
      setPKey('');
      toast.success('Property added');
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const deleteProp = async (id: string) => {
    if (!selected) return;
    if (!confirm('Delete property?')) return;
    try {
      await api(`/domains/${selected.id}/properties/${id}`, { method: 'DELETE' });
      const list = await api<Property[]>(`/domains/${selected.id}/properties`);
      setProperties(list);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="accent-text text-2xl font-semibold">Domains</h1>
        <Button onClick={() => { resetForm(); setOpen(true); }}>New Domain</Button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-3">Display Name</th>
              <th className="p-3">Key</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {domains.map((d) => (
              <tr key={d.id} className="border-t border-border">
                <td className="p-3">{d.display_name}</td>
                <td className="p-3 text-muted-foreground">{d.data_name}</td>
                <td className="p-3 flex gap-2">
                  <Button onClick={() => openProps(d)} className="bg-accent text-foreground hover:bg-accent/80">Properties</Button>
                  <Button onClick={() => { setEdit(d); setName(d.display_name); setKey(d.data_name); setOpen(true); }}>Edit</Button>
                  <Button onClick={() => onDelete(d.id)} className="bg-destructive hover:bg-destructive/90">Delete</Button>
                </td>
              </tr>
            ))}
            {domains.length === 0 && !loading ? (
              <tr><td className="p-3 text-muted-foreground" colSpan={3}>No domains yet.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit ? 'Edit Domain' : 'New Domain'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Display Name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Key</label>
              <Input value={key} onChange={(e) => setKey(e.target.value)} />
            </div>
            <div className="pt-2 flex justify-end"><Button onClick={onSave}>{edit ? 'Save' : 'Create'}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={propOpen} onOpenChange={setPropOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Properties — {selected?.display_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input placeholder="Display name" value={pName} onChange={(e) => setPName(e.target.value)} />
              <Input placeholder="key" value={pKey} onChange={(e) => setPKey(e.target.value)} />
              <Input placeholder="type" value={pType} onChange={(e) => setPType(e.target.value)} />
              <Button onClick={saveProp}>Add</Button>
            </div>
            <div className="border rounded-md overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted"><tr><th className="p-2 text-left">Name</th><th className="p-2 text-left">Key</th><th className="p-2 text-left">Type</th><th className="p-2">Actions</th></tr></thead>
                <tbody>
                  {properties.map((p) => (
                    <tr key={p.id} className="border-t border-border">
                      <td className="p-2">{p.display_name}</td>
                      <td className="p-2 text-muted-foreground">{p.data_name}</td>
                      <td className="p-2 text-muted-foreground">{p.data_type}</td>
                      <td className="p-2 text-right"><Button className="bg-destructive hover:bg-destructive/90" onClick={() => deleteProp(p.id)}>Delete</Button></td>
                    </tr>
                  ))}
                  {properties.length === 0 && (
                    <tr><td className="p-2 text-muted-foreground" colSpan={4}>No properties</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
