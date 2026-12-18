import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { BookOpenCheck, GraduationCap, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { getSafeNextPath } from "@/components/ProtectedRoute";

type LoginRole = "parent" | "teacher";
type FormMode = "login" | "activate" | "register-school";

export default function RoleLogin({ role }: { role: LoginRole }) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();
  const isParent = role === "parent";
  const [mode, setMode] = useState<FormMode>("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", schoolName: "" });
  const [mockEmail, setMockEmail] = useState("");
  const requestedPath = typeof window !== "undefined" ? getSafeNextPath(new URLSearchParams(window.location.search).get("next")) : null;
  const destination = requestedPath && ((isParent && requestedPath === "/parent-portal") || (!isParent && requestedPath !== "/parent-portal")) ? requestedPath : (isParent ? "/parent-portal" : "/");
  const utils = trpc.useUtils();
  const login = trpc.auth.login.useMutation({ onSuccess: async () => { await utils.auth.me.invalidate(); setLocation(destination); }, onError: error => toast.error(loginHelpMessage(error.message, isParent)) });
  const mockLogin = trpc.auth.mockLogin.useMutation({ onSuccess: async () => { await utils.auth.me.invalidate(); setLocation(destination); }, onError: error => toast.error(error.message) });
  const activateInvite = trpc.auth.activateInvite.useMutation({ onSuccess: async () => { await utils.auth.me.invalidate(); setLocation(destination); }, onError: error => toast.error(accountActionMessage(error.message, isParent)) });
  const registerSchool = trpc.auth.registerSchool.useMutation({ onSuccess: async () => { await utils.auth.me.invalidate(); setLocation("/"); }, onError: error => toast.error(accountActionMessage(error.message, false)) });
  const hasExpectedRole = isParent ? user?.role === "parent" : Boolean(user && user.role !== "parent");

  useEffect(() => {
    if (!loading && hasExpectedRole) setLocation(isParent ? "/parent-portal" : "/");
  }, [hasExpectedRole, isParent, loading, setLocation]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mode === "login") login.mutate({ email: form.email, password: form.password, role });
    else if (mode === "register-school") registerSchool.mutate(form);
    else activateInvite.mutate({ ...form, role });
  };
  const busy = login.isPending || mockLogin.isPending || activateInvite.isPending || registerSchool.isPending;
  const title = isParent ? "Parent portal" : "Teacher portal";
  const modeTitle = mode === "login" ? "Sign in" : mode === "register-school" ? "Create your school account" : `Activate your ${isParent ? "parent" : "teacher"} account`;
  const submitMockLogin = (event: FormEvent) => { event.preventDefault(); mockLogin.mutate({ email: mockEmail, role }); };

  return <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground">
    <div className="w-full max-w-md space-y-5">
      <div className="text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">{isParent ? <GraduationCap className="h-7 w-7" /> : <BookOpenCheck className="h-7 w-7" />}</div><p className="mt-4 text-sm font-semibold tracking-wide text-primary">TeachGrade</p><h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1><p className="mt-3 text-sm text-muted-foreground">{isParent ? "View only the children linked to your parent account." : "Manage students, marks, attendance, and parent communication."}</p></div>
      {user && !hasExpectedRole && <Card className="border-amber-200 bg-amber-50"><CardContent className="flex gap-3 p-4 text-sm text-amber-900"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" /><p>This account is not registered for this portal. Sign out first or use the email invited by your school.</p></CardContent></Card>}
      <Card><CardHeader><CardTitle>{modeTitle}</CardTitle><CardDescription>{mode === "login" ? "Use the same email you registered or were invited with." : mode === "register-school" ? "Create your school administrator account. Your password only needs 8 characters." : `Paste the exact email invited by your school. Your password only needs 8 characters.`}</CardDescription></CardHeader><CardContent><form onSubmit={submit} className="space-y-4">
        {mode !== "login" && <Field label="Full name"><Input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder={isParent ? "Mary Wanjiku" : "Josephine Njeri"} /></Field>}
        <Field label="Email"><Input required type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} placeholder="you@school.org" /></Field>
        <Field label="Password"><Input required type="password" minLength={8} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} placeholder="8 or more characters" autoComplete={mode === "login" ? "current-password" : "new-password"} /></Field>
        {mode === "register-school" && <Field label="School name"><Input required value={form.schoolName} onChange={event => setForm({ ...form, schoolName: event.target.value })} placeholder="Green Valley School" /></Field>}
        <Button type="submit" className="w-full" size="lg" disabled={busy || Boolean(user && !hasExpectedRole)}>{busy ? "Please wait…" : modeTitle}</Button>
      </form></CardContent></Card>
      {import.meta.env.DEV && <Card className="border-dashed border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/20"><CardHeader className="pb-3"><CardTitle className="text-sm">Local testing mode</CardTitle><CardDescription className="text-xs">Development only. Enter any name or email to preview this portal without a real account.</CardDescription></CardHeader><CardContent><form onSubmit={submitMockLogin} className="flex gap-2"><Input aria-label="Mock name or email" value={mockEmail} onChange={event => setMockEmail(event.target.value)} placeholder="demo@example.com" required /><Button type="submit" variant="secondary" disabled={busy}>{mockLogin.isPending ? "Opening…" : "Use mock login"}</Button></form></CardContent></Card>}
      <Card className="border-blue-200 bg-blue-50/60 dark:border-blue-900 dark:bg-blue-950/20"><CardHeader className="pb-3"><CardTitle className="text-sm">How access works</CardTitle></CardHeader><CardContent className="space-y-2 text-xs leading-5 text-muted-foreground">{isParent ? <><p><strong className="text-foreground">Parent:</strong> your school must invite this email and link your child before you can activate the account.</p><p>After activation, sign in here with the same email and the password you created.</p></> : <><p><strong className="text-foreground">Teacher:</strong> a school administrator must invite this email before you can activate the account.</p><p><strong className="text-foreground">Administrator:</strong> use <em>Register a new school</em> to create the first school account.</p></>}<p>If you already activated the account but forgot the password, use <Link href="/forgot-password" className="font-medium text-primary hover:underline">Forgot password?</Link></p></CardContent></Card>
      <div className="space-y-2 text-center text-sm text-muted-foreground">
        {mode === "login" && <><button type="button" onClick={() => setMode("activate")} className="font-medium text-primary hover:underline">First time? Activate an invited account</button>{!isParent && <><span className="mx-2">·</span><button type="button" onClick={() => setMode("register-school")} className="font-medium text-primary hover:underline">Register a new school</button></>}</>}
        {mode !== "login" && <button type="button" onClick={() => setMode("login")} className="font-medium text-primary hover:underline">Already have an account? Sign in</button>}
        {mode === "login" && <p><Link href="/forgot-password" className="font-medium text-primary hover:underline">Forgot password?</Link></p>}
        {mode === "login" && <p><Link href={`/magic-login?role=${role}`} className="font-medium text-primary hover:underline">Email me a sign-in link</Link></p>}
        <p>Need the other portal? <Link href={isParent ? "/teacher-login" : "/parent-login"} className="font-medium text-primary hover:underline">Go to {isParent ? "teacher" : "parent"} login</Link></p>
      </div>
    </div>
  </main>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block space-y-1.5"><span className="text-sm font-medium">{label}</span>{children}</label>; }

function loginHelpMessage(message: string, isParent: boolean) {
  if (message.includes("not registered as a parent")) return "This email belongs to a teacher or administrator account. Use the Teacher portal.";
  if (message.includes("not registered as a teacher")) return "This email belongs to a parent account. Use the Parent portal.";
  if (message.includes("Incorrect email or password")) {
    return isParent
      ? "We could not sign you in. The parent account must be activated by the school, and the email and password must match."
      : "We could not sign you in. Teachers must be invited and activate their account; administrators must register a school first. Check the email and password, or use Forgot password.";
  }
  return message;
}

function accountActionMessage(message: string, isParent: boolean) {
  if (message.includes("Password must be at least 8 characters")) return "Choose a password with at least 8 characters.";
  if (message.includes("already exists")) return "An account already exists for this email. Use Sign in or Forgot password instead.";
  if (message.includes("No pending") || message.includes("No pending parent")) return isParent ? "No parent invitation was found for this exact email. Ask the school to invite this email, then activate it here." : "No teacher invitation was found for this exact email. Ask the school administrator to invite this email, then activate it here.";
  return message;
}
