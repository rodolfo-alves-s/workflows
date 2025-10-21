"use client";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LoaderOverlay } from "@/components/ui/loader-overlay";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export default function RegisterOrgPage() {
  const router = useRouter();
  const params = useParams<{ organization: string }>();
  const tenantSecret = params.organization;
  const [orgName, setOrgName] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/tenant/by-secret/${tenantSecret}`);
        if (!res.ok) throw new Error("Invalid invite");
        const data = (await res.json()) as { id: string; name: string };
        if (active) setOrgName(data.name);
      } catch (e: any) {
        if (active) setError(e?.message ?? "Invalid invite");
      }
    })();
    return () => {
      active = false;
    };
  }, [tenantSecret]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const parts = name.trim().split(/\s+/).filter(Boolean);
      if (parts.length < 2 || parts.some((p) => p.length < 2)) {
        throw new Error("Por favor, informe seu nome completo");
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
            <h1 className="accent-text text-4xl font-semibold tracking-tight">Create your account</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {orgName ? (
                <>You are joining <span className="font-medium text-foreground">{orgName}</span></>
              ) : (
                <>Validating your invite…</>
              )}
            </p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="name">Full name</label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="email">Email</label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="password">Password</label>
              <div className="relative">
                <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required className="pr-10" />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-2 my-auto h-6 w-6 text-muted-foreground hover:text-foreground transition"
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>
                  ) : (
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3l18 18"/><path d="M10.6 10.6a3 3 0 104.24 4.24"/><path d="M9.88 4.26A10.94 10.94 0 0122 12s-3.5 7-10 7a10.94 10.94 0 01-6.37-2.1"/><path d="M7.1 7.1A10.7 10.7 0 002 12s3.5 7 10 7c1.77 0 3.42-.43 4.9-1.18"/></svg>
                  )}
                </button>
              </div>
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <motion.div whileTap={{ scale: 0.98 }}>
              <Button type="submit" disabled={loading || !orgName} className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
                {loading ? "Registrando..." : "Criar conta"}
              </Button>
            </motion.div>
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
      <LoaderOverlay show={loading} label={orgName ? `Creating ${orgName} account...` : "Checking invite..."} />
    </main>
  );
}
