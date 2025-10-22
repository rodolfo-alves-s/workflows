"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Wrench, Layers3, Webhook } from 'lucide-react';
import {
  Sidebar,
  SidebarProvider,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { isAdmin } from '@/lib/auth';

function NavLink({ href, label, icon: Icon }: { href: string; label: string; icon: any }) {
  const pathname = usePathname();
  const active = pathname === href || pathname?.startsWith(href + '/');
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={!!active}>
        <Link href={href}>
          <Icon />
          <span>{label}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const showAdmin = typeof window !== 'undefined' ? isAdmin() : false;
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="px-3 py-2">
          <div className="accent-text text-base font-semibold">Workflows</div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Geral</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <NavLink href="/" label="Painel" icon={LayoutDashboard} />
                <NavLink href="/boards" label="Quadros" icon={Layers3} />
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
              {showAdmin ? (
                <SidebarGroup>
                  <SidebarGroupLabel>Admin</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      <NavLink href="/admin/domains" label="Domínios" icon={Wrench} />
                      <NavLink href="/admin/webhooks" label="Webhooks" icon={Webhook} />
                      <NavLink href="/admin/mapping-docs" label="Mappings" icon={Wrench} />
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              ) : null}
        </SidebarContent>
        <SidebarFooter />
      </Sidebar>
      <SidebarInset>
        <div className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-border bg-background/80 px-3">
          <SidebarTrigger />
          <div className="text-sm text-muted-foreground">Pressione Ctrl/Cmd+B para alternar</div>
        </div>
        <div className="p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
