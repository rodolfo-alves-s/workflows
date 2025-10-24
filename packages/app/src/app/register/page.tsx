"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Carregando…</div>}>
      <RegisterPageInner />
    </Suspense>
  );
}

function RegisterPageInner() {
  const router = useRouter();
  const search = useSearchParams();
  const tenantSecret = search.get("secret") ?? "";
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // Basic client-side validation for full name: at least two words >=2 chars
      const parts = name.trim().split(/\s+/).filter(Boolean);
      if (parts.length < 2 || parts.some((p) => p.length < 2)) {
        throw new Error('Por favor, informe seu nome completo');
      }
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tenantSecret, email, name, password }),
      });
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `Register failed: ${res.status}`);
      }
      const data = (await res.json()) as { token: string };
      localStorage.setItem("token", data.token);
      router.push("/");
    } catch (err: any) {
      setError(err?.message ?? "Unexpected error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      <div className="flex items-center justify-center p-8">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md glass-card border border-border rounded-2xl p-8"
        >
          <div className="mb-6">
            <h1 className="accent-text text-4xl font-semibold tracking-tight">Crie sua conta</h1>
            <p className="mt-1 text-sm text-muted-foreground">Você foi convidado para entrar em uma organização.</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="name">Nome completo</label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="email">E-mail</label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="password">Senha</label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <motion.div whileTap={{ scale: 0.98 }}>
              <Button type="submit" disabled={loading || !tenantSecret} className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
                {loading ? "Registrando..." : "Criar conta"}
              </Button>
            </motion.div>
            {!tenantSecret ? (
              <p className="text-xs text-red-600">Convite inválido. Solicite ao administrador o link de convite.</p>
            ) : null}
          </form>
          <div className="mt-6 text-xs text-muted-foreground text-right">
            <Link href="/login" className="text-brand hover:underline">Já tem conta? Entrar</Link>
          </div>
        </motion.div>
      </div>
      <div className="hidden md:block relative overflow-hidden">
        <motion.div
          initial={{ scale: 1.05, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="absolute inset-0 bg-gradient-to-br from-[#dbeafe] via-[#e9d5ff] to-[#fef3c7]"
        />
        <div className="relative h-full flex items-center justify-center">
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="w-64 h-64 rounded-2xl bg-white/80 shadow-2xl border border-border flex items-center justify-center"
          >
            <div className="accent-text text-2xl font-semibold text-brand">Join Workflows</div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
