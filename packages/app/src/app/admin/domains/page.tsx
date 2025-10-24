"use client";
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

type Domain = { id: string; tenant_id: string; display_name: string; data_name: string; created_at: string; primary_key_property_id?: string | null };
type Property = { id: string; domain_id: string; display_name: string; data_name: string; data_type: string; user_visible?: boolean };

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
  const [cardinality, setCardinality] = useState<'one_to_one'|'one_to_many'|'many_to_one'|'many_to_many'>('many_to_one');
  const [allDomains, setAllDomains] = useState<Domain[]>([]);
  const [refDomainId, setRefDomainId] = useState<string>('');
  const [refProperties, setRefProperties] = useState<Property[]>([]);
  const [refPropertyId, setRefPropertyId] = useState<string>('');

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
      setAllDomains(data);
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
    setPropOpen(true);
    try {
      // Fetch fresh domain details to ensure primary_key_property_id is up-to-date
      const fresh = await api<Domain>(`/domains/${d.id}`);
      setSelected(fresh);
      const list = await api<Property[]>(`/domains/${d.id}/properties`);
      setProperties([...list].sort((a,b)=> a.display_name.localeCompare(b.display_name)));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const saveProp = async () => {
    if (!selected) return;
    // Basic validations (livre para padrões da empresa)
    if (!pName.trim()) { toast.error('Informe o nome da propriedade'); return; }
    if (!pKey.trim()) { toast.error('Informe a chave da propriedade'); return; }
    if (properties.some(p=> p.data_name === pKey)) { toast.error('Já existe uma propriedade com essa chave'); return; }
    try {
      await api(`/domains/${selected.id}/properties`, {
        method: 'POST',
        body: JSON.stringify({
          displayName: pName,
          dataName: pKey,
          dataType: pType,
          referenceTargetDomainId: pType === 'reference' ? refDomainId || null : null,
          referenceTargetPropertyId: pType === 'reference' ? refPropertyId || null : null,
          referenceCardinality: pType === 'reference' ? cardinality : undefined,
          userVisible: true,
        }),
      });
      const list = await api<Property[]>(`/domains/${selected.id}/properties`);
      setProperties([...list].sort((a,b)=> a.display_name.localeCompare(b.display_name)));
      setPName('');
      setPKey('');
      setRefDomainId('');
      setRefPropertyId('');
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
        <h1 className="accent-text text-2xl font-semibold">Domínios</h1>
        <Button onClick={() => { resetForm(); setOpen(true); }}>Novo domínio</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border/60 bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/70 text-left">
            <tr>
              <th className="p-3">Nome</th>
              <th className="p-3">Chave</th>
              <th className="p-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {domains.map((d) => (
              <tr key={d.id} className="border-t border-border/60">
                <td className="p-3">{d.display_name}</td>
                <td className="p-3 text-muted-foreground">{d.data_name}</td>
                <td className="p-3 flex gap-2">
                  <Button onClick={() => openProps(d)} className="bg-accent text-foreground hover:bg-accent/80">Propriedades</Button>
                  <Button onClick={() => { setEdit(d); setName(d.display_name); setKey(d.data_name); setOpen(true); }}>Editar</Button>
                  <Button onClick={() => onDelete(d.id)} className="bg-destructive hover:bg-destructive/90">Excluir</Button>
                </td>
              </tr>
            ))}
            {domains.length === 0 && !loading ? (
              <tr><td className="p-3 text-muted-foreground" colSpan={3}>Nenhum domínio ainda.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit ? 'Editar domínio' : 'Novo domínio'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Nome</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-muted-foreground">Chave</label>
              <Input value={key} onChange={(e) => setKey(e.target.value)} />
            </div>
            <div className="pt-2 flex justify-end"><Button onClick={onSave}>{edit ? 'Salvar' : 'Criar'}</Button></div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={propOpen} onOpenChange={setPropOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Propriedades — {selected?.display_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Input placeholder="Nome" value={pName} onChange={(e) => setPName(e.target.value)} />
              <Input placeholder="chave" value={pKey} onChange={(e) => setPKey(e.target.value)} />
              <select
                className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                value={pType}
                onChange={(e) => setPType(e.target.value)}
              >
                <option value="string">texto</option>
                <option value="number">number</option>
                <option value="boolean">booleano</option>
                <option value="date">data</option>
                <option value="reference">relacionamento</option>
              </select>
              {pType === 'reference' ? (
                <>
                  <select
                    className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                    value={refDomainId}
                    onChange={async (e) => {
                      const id = e.target.value; setRefDomainId(id); setRefPropertyId('');
                      if (id) {
                        try { const props = await api<Property[]>(`/domains/${id}/properties`); setRefProperties(props); } catch (err:any) { toast.error(err.message); }
                      } else { setRefProperties([]); }
                    }}
                  >
                    <option value="">Domínio de destino…</option>
                    {allDomains.filter(d => !selected || d.id !== selected.id).map(d => (
                      <option key={d.id} value={d.id}>{d.display_name}</option>
                    ))}
                  </select>
                  <select
                    className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                    value={refPropertyId}
                    onChange={(e) => setRefPropertyId(e.target.value)}
                    disabled={!refDomainId}
                  >
                    <option value="">Propriedade de destino…</option>
                    {refProperties.map(p => (
                      <option key={p.id} value={p.id}>{p.display_name}</option>
                    ))}
                  </select>
                  <select
                    className="h-10 rounded-md border border-border bg-background px-3 text-sm"
                    value={cardinality}
                    onChange={(e)=> setCardinality(e.target.value as any)}
                  >
                    <option value="one_to_one">1 → 1 (um deste para um daquele)</option>
                    <option value="one_to_many">1 → N (um deste para muitos daquele)</option>
                    <option value="many_to_one">N → 1 (muitos deste para um daquele)</option>
                    <option value="many_to_many">N ↔ N (muitos para muitos)</option>
                  </select>
                </>
              ) : null}
              <Button onClick={saveProp}>Adicionar</Button>
            </div>
            <div className="border border-border/60 rounded-lg overflow-hidden bg-card">
              <table className="w-full text-sm">
                <thead className="bg-muted/70">
                  <tr>
                    <th className="p-2 text-left">Nome</th>
                    <th className="p-2 text-left">Chave</th>
                    <th className="p-2 text-left">Tipo</th>
                    <th className="p-2 text-left">Relação</th>
                    <th className="p-2 text-left">
                      <TooltipProvider><Tooltip><TooltipTrigger asChild><span className="underline decoration-dotted cursor-help">Primária</span></TooltipTrigger><TooltipContent>Propriedade única que identifica registros (chave primária)</TooltipContent></Tooltip></TooltipProvider>
                    </th>
                    <th className="p-2 text-left">
                      <TooltipProvider><Tooltip><TooltipTrigger asChild><span className="underline decoration-dotted cursor-help">Visível</span></TooltipTrigger><TooltipContent>Controla se esta propriedade é exibida na UI</TooltipContent></Tooltip></TooltipProvider>
                    </th>
                    <th className="p-2">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map((p) => (
                    <tr key={p.id} className="border-t border-border/60">
                      <td className="p-2">{p.display_name}</td>
                      <td className="p-2 text-muted-foreground">{p.data_name}</td>
                      <td className="p-2 text-muted-foreground">{p.data_type}</td>
                      <td className="p-2">
                        {p.data_type === 'reference' ? (
                          <select
                            className="h-8 rounded-md border border-border bg-background px-2 text-xs"
                            value={(p as any).reference_cardinality ?? 'many_to_one'}
                            onChange={async (e)=>{
                              const val = e.target.value as any;
                              try {
                                await api(`/domains/${selected?.id}/properties/${p.id}`, { method:'PUT', body: JSON.stringify({ referenceCardinality: val }) });
                                setProperties(prev=> prev.map(x=> x.id===p.id? { ...x, reference_cardinality: val } : x));
                                toast.success('Cardinalidade atualizada');
                              } catch(err:any){ toast.error(err.message); }
                            }}
                          >
                            <option value="one_to_one">1 → 1</option>
                            <option value="one_to_many">1 → N</option>
                            <option value="many_to_one">N → 1</option>
                            <option value="many_to_many">N ↔ N</option>
                          </select>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="p-2">
                        <input
                          type="radio"
                          name="pk"
                          checked={selected?.primary_key_property_id===p.id}
                          onChange={async ()=>{
                            try {
                              await api(`/domains/${selected?.id}/primary_key`, { method:'PUT', body: JSON.stringify({ propertyId: p.id }) });
                              setSelected(s=> s? { ...s, primary_key_property_id: p.id } as Domain : s);
                              setDomains(prev=> prev.map(dom=> dom.id===selected?.id ? { ...dom, primary_key_property_id: p.id } as Domain : dom));
                              toast.success('Chave primária definida');
                            } catch(e:any){ toast.error(e.message);} }
                          }
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="checkbox"
                          checked={p.user_visible!==false}
                          onChange={async (e)=>{
                            const checked = (e.currentTarget as HTMLInputElement).checked;
                            try {
                              await api(`/domains/${selected?.id}/properties/${p.id}`, { method:'PUT', body: JSON.stringify({ userVisible: checked }) });
                              setProperties(prev=> prev.map(x=> x.id===p.id? { ...x, user_visible: checked } : x));
                            } catch(err:any){ toast.error(err.message); }
                          }}
                        />
                      </td>
                      <td className="p-2 text-right"><Button className="bg-destructive hover:bg-destructive/90" onClick={() => deleteProp(p.id)}>Excluir</Button></td>
                    </tr>
                  ))}
                  {properties.length === 0 && (
                    <tr><td className="p-2 text-muted-foreground" colSpan={7}>Nenhuma propriedade</td></tr>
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

