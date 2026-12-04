import { useState } from "react";
import {
  BookOpenCheck,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/lib/supabase";

export default function Auth() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });

        if (signUpError) throw signUpError;

        if (data.session) {
          setInfo("Account created and signed in.");
        } else {
          setInfo(
            "Account created. Check your email (or local Inbucket at http://127.0.0.1:54324) for confirmation.",
          );
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-2">
      {/* Left branding panel */}
      <div className="hidden flex-col justify-between bg-emerald-950 p-10 text-emerald-50 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
            <BookOpenCheck className="size-5" />
          </div>
          <div>
            <span className="text-lg font-semibold tracking-tight text-white">
              Khata Agent
            </span>
            <p className="text-xs text-emerald-300/80">
              Digital Udhaar &amp; Hisab-Kitab
            </p>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-700/60 bg-emerald-900/50 px-3 py-1 text-xs font-medium text-emerald-200">
            <Sparkles className="size-3.5" />
            AI-Assisted Shop Bookkeeping
          </div>
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Manage daily udhaar, recoveries, and customer accounts without the
            paperwork.
          </h1>
          <p className="text-sm leading-relaxed text-emerald-200/80">
            Type transactions naturally in English or Roman Urdu. Khata Agent
            prepares structured ledger proposals for your approval before
            anything touches your books.
          </p>

          <div className="space-y-3 pt-2 text-sm text-emerald-100/90">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
              <span>Human-in-the-loop approval before ledger recording</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
              <span>Live PKR udhaar balances &amp; payment history</span>
            </div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="size-4 shrink-0 text-emerald-400" />
              <span>Row-level security isolating your shop&apos;s data</span>
            </div>
          </div>
        </div>

        <p className="text-xs text-emerald-300/60">
          Built for Pakistani retail &amp; wholesale shopkeepers.
        </p>
      </div>

      {/* Right auth form */}
      <div className="flex min-h-screen items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <BookOpenCheck className="size-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Khata Agent
              </h1>
              <p className="text-xs text-muted-foreground">
                Digital Udhaar &amp; Hisab-Kitab
              </p>
            </div>
          </div>

          <Card className="border-border/80 shadow-sm">
            <CardHeader>
              <CardTitle className="text-xl">
                {mode === "login"
                  ? "Sign in to your shop"
                  : "Create your shop account"}
              </CardTitle>
              <CardDescription>
                {mode === "login"
                  ? "Enter your credentials to open your digital khata."
                  : "Start tracking customer udhaar and payments securely."}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleAuth} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="auth-email">Email address</Label>
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@myshop.pk"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="auth-password">Password</Label>
                  <Input
                    id="auth-password"
                    type="password"
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {info && (
                  <Alert variant="success">
                    <AlertDescription>{info}</AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={loading || !email.trim() || password.length < 6}
                >
                  <Lock className="size-4" />
                  {loading
                    ? "Please wait..."
                    : mode === "login"
                      ? "Sign in"
                      : "Create account"}
                </Button>
              </form>

              <div className="mt-5 border-t pt-4 text-center text-sm text-muted-foreground">
                {mode === "login" ? (
                  <>
                    New to Khata Agent?{" "}
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => {
                        setMode("signup");
                        setError("");
                        setInfo("");
                      }}
                      className="h-auto p-0"
                    >
                      Create an account
                    </Button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => {
                        setMode("login");
                        setError("");
                        setInfo("");
                      }}
                      className="h-auto p-0"
                    >
                      Sign in
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
