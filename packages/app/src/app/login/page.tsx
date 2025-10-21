"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error(`Login failed: ${res.status}`);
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
            <h1 className="accent-text text-4xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sign in to continue.</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="email">Email</label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2.5">
              <label className="text-xs font-medium text-muted-foreground" htmlFor="password">Password</label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            <motion.div whileTap={{ scale: 0.98 }}>
              <Button type="submit" disabled={loading} className="w-full bg-brand text-brand-foreground hover:bg-brand/90">
                {loading ? "Signing in..." : "Sign in"}
              </Button>
            </motion.div>
          </form>
          <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
            <span>Use your email and password.</span>
            <Link href="/register" className="text-brand hover:underline">Create account</Link>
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
            <div className="accent-text text-2xl font-semibold text-brand">Workflows</div>
          </motion.div>
        </div>
      </div>
    </main>
  );
}
