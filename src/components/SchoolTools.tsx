import { ReactNode } from 'react';
import { AlertCircle, LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function Metric({ label, value, icon: Icon, hint }: { label: string; value: ReactNode; icon: LucideIcon; hint?: string }) {
  return <div className="flex items-center gap-4 rounded-lg border bg-card p-5 shadow-sm"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-6 w-6" /></div><div className="min-w-0"><p className="text-xs text-muted-foreground font-semibold">{label}</p><p className="text-xl font-extrabold tabular-nums break-words">{value}</p>{hint && <p className="text-xs text-muted-foreground mt-1">{hint}</p>}</div></div>;
}
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="school-section"><div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4 mb-4"><h2 className="text-base font-extrabold">{title}</h2>{action}</div>{children}</section>;
}
export function Choice({ label, value, onChange, options, disabled }: { label: string; value: string; onChange: (value:string)=>void; options: { value:string; label:string }[]; disabled?: boolean }) {
  return <div className="space-y-1.5 min-w-0"><label className="text-xs font-bold text-muted-foreground">{label}</label><Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger aria-label={label} className="h-11"><SelectValue placeholder={`Select ${label.toLowerCase()}`} /></SelectTrigger><SelectContent>{options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}
export function LoadError({ error, retry }: { error: unknown; retry?: ()=>void }) {
  if (!error) return null;
  return <div role="alert" className="flex flex-wrap items-center gap-3 border border-destructive/30 bg-destructive/10 p-4 rounded-lg text-destructive"><AlertCircle className="h-5 w-5"/><p className="flex-1 text-sm">{error instanceof Error ? error.message : 'Could not load these records.'}</p>{retry && <Button variant="outline" onClick={retry}>Retry</Button>}</div>;
}
export function EmptyState({ children }: { children: ReactNode }) { return <p className="py-12 text-center text-sm text-muted-foreground border border-dashed rounded-lg">{children}</p>; }