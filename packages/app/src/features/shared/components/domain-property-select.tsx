'use client';
import { useMemo, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export type DPProperty = { id: string; display_name: string };
export type DPDomain = { id: string; display_name: string; properties: DPProperty[] };

export function DomainPropertySelect({
  domains,
  value,
  onChange,
  placeholder = 'Escolha a propriedade…',
}: {
  domains: DPDomain[];
  value?: string;
  onChange: (propertyId: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [activeDomain, setActiveDomain] = useState<string | null>(domains[0]?.id ?? null);
  const [q, setQ] = useState('');
  const flat = useMemo(
    () => domains.flatMap((d) => d.properties.map((p) => ({ ...p, _domain: d }))),
    [domains],
  );
  const selected = flat.find((p) => p.id === value);
  const activeProps = useMemo(() => {
    const dom = domains.find((d) => d.id === activeDomain);
    const list = dom ? dom.properties : [];
    return list.filter((p) => p.display_name.toLowerCase().includes(q.toLowerCase()));
  }, [domains, activeDomain, q]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className="w-full justify-between border border-border bg-background hover:bg-accent px-3"
        >
          <span className="truncate text-left">
            <span className="text-xs text-muted-foreground mr-1">
              {selected
                ? `${selected.display_name} de ${selected._domain.display_name}`
                : domains[0]?.display_name}
            </span>
          </span>
          <span className="text-muted-foreground">›</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[560px] z-60 bg-background">
        <div className="grid grid-cols-[200px_1fr] gap-2">
          <div className="bg-card rounded-md border border-border/60 overflow-auto max-h-60">
            {domains.map((d) => (
              <button
                key={d.id}
                onMouseEnter={() => setActiveDomain(d.id)}
                onClick={() => setActiveDomain(d.id)}
                className={`w-full text-left px-3 py-2 text-sm hover:bg-accent ${activeDomain === d.id ? 'bg-accent' : ''}`}
              >
                <div className="flex items-center justify-between">
                  <span className="truncate">{d.display_name}</span>
                  <span className="text-muted-foreground">›</span>
                </div>
              </button>
            ))}
          </div>
          <div className="bg-card rounded-md border border-border/60 p-2 overflow-auto max-h-60">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar propriedade"
              className="h-8 mb-2"
            />
            <div className="space-y-1">
              {activeProps.map((p) => (
                <button
                  key={p.id}
                  className={`w-full text-left px-2 py-1 rounded-md hover:bg-accent text-sm ${p.id === value ? 'bg-accent' : ''}`}
                  onClick={() => {
                    onChange(p.id);
                    setOpen(false);
                  }}
                >
                  {p.display_name}
                </button>
              ))}
              {activeProps.length === 0 && (
                <div className="text-xs text-muted-foreground px-2">Nenhuma propriedade</div>
              )}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
