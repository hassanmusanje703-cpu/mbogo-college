import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Banknote, Download, Plus, Receipt, Trash2, Wallet } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSchoolDirectory } from '@/hooks/useSchoolDirectory';
import { PortalShell } from '@/components/PortalShell';
import { Choice, EmptyState, LoadError, Metric, Section } from '@/components/SchoolTools';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { feeEntrySchema, feeSummary, money } from '@/lib/schoolOperations';
import { toCsv } from '@/lib/analytics';

export default function FinancePage() {
  const { user, isAdmin } = useAuth();
  const directory = useSchoolDirectory();
  const editable = isAdmin || (user?.role as string) === 'finance';
  const [year,setYear]=useState(''); const [term,setTerm]=useState('Term 1'); const [student,setStudent]=useState('all');
  const [search,setSearch]=useState(''); const [open,setOpen]=useState(false); const [saving,setSaving]=useState(false);
  const [kind,setKind]=useState('payment'); const [amount,setAmount]=useState(''); const [reference,setReference]=useState(''); const [method,setMethod]=useState('Cash'); const [payStudent,setPayStudent]=useState('');
  const yearId=year || directory.data?.years.find(y=>y.is_current)?.id || directory.data?.years[0]?.id || '';
  const entries = useQuery({ queryKey:['fee-entries',user?.id,yearId,term,student], enabled:!!user && !!yearId, queryFn:async()=>{
    const out=[];
    for(let offset=0;;offset+=1000){
      let query=supabase.from('fee_entries').select('*').eq('academic_year_id',yearId).eq('term',term).order('created_at',{ascending:false}).order('id').range(offset,offset+999);
      if(student!=='all') query=query.eq('student_id',student);
      const {data,error}=await query;if(error)throw error;out.push(...(data??[]));if(!data || data.length<1000)break;
    }return out;
  }});
  const summary=feeSummary(entries.data??[]);
  const students=(directory.data?.students??[]).filter(s=>`${s.full_name} ${s.admission_number}`.toLowerCase().includes(search.toLowerCase()));
  const name=(id:string)=>directory.data?.students.find(s=>s.id===id)?.full_name ?? 'Student';
  const save=async()=>{
    if(!user)return;setSaving(true);
    try{
      const payload=feeEntrySchema.parse({student_id:payStudent,academic_year_id:yearId,term,kind,amount:Number(amount),reference,method:kind==='charge'?'Invoice':method});
      const {error}=await supabase.from('fee_entries').insert([{...payload,recorded_by:user.id} as any]);if(error)throw error;
      await entries.refetch();setOpen(false);setAmount('');setReference('');toast({title:kind==='charge'?'Fee charge recorded':'Payment recorded'});
    }catch(error){toast({variant:'destructive',title:'Could not record entry',description:error instanceof Error?error.message:'Please retry.'});}finally{setSaving(false);}
  };
  const remove=async(id:string)=>{if(!window.confirm('Remove this ledger entry? The student balance will be recalculated.'))return;const {error}=await supabase.from('fee_entries').delete().eq('id',id);if(error)toast({variant:'destructive',title:'Could not remove entry',description:error.message});else await entries.refetch();};
  const download=()=>{const rows=[['Student','Kind','Amount UGX','Reference','Method','Date'],...(entries.data??[]).map(e=>[name(e.student_id),e.kind,e.amount,e.reference,e.method,e.created_at])];const url=URL.createObjectURL(new Blob([toCsv(rows)],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`mcs-fees-${term}.csv`;a.click();URL.revokeObjectURL(url);};
  return <PortalShell title="School Fees" subtitle="Mbogo College School fee ledger" actions={editable && <Button disabled={!yearId} onClick={()=>{setPayStudent(student==='all'?'':student);setOpen(true);}}><Plus className="h-4 w-4 mr-2"/>Record fee entry</Button>}><div className="space-y-6">
    <LoadError error={directory.error || entries.error} retry={()=>{directory.refetch();entries.refetch();}}/>
    <div className="grid gap-4 lg:grid-cols-3"><Metric label="Fees charged" value={money(summary.charges)} icon={Receipt}/><Metric label="Payments recorded" value={money(summary.payments)} icon={Banknote}/><Metric label="Balance" value={money(summary.balance)} icon={Wallet} hint={summary.balance<0?'Credit balance':undefined}/></div>
    <div className="grid sm:grid-cols-3 gap-4 school-filters"><Choice label="Academic year" value={yearId} onChange={setYear} options={(directory.data?.years??[]).map(y=>({value:y.id,label:y.name}))}/><Choice label="Term" value={term} onChange={setTerm} options={['Term 1','Term 2','Term 3'].map(t=>({value:t,label:t}))}/><Choice label="Student" value={student} onChange={setStudent} options={[{value:'all',label:'All accessible students'},...(directory.data?.students??[]).map(s=>({value:s.id,label:`${s.full_name} · ${s.admission_number}`}))]}/></div>
    <Section title="Recent fee entries" action={<Button variant="outline" onClick={download} disabled={!entries.data?.length}><Download className="h-4 w-4 mr-2"/>Export ledger</Button>}>
      {entries.isLoading?<p>Loading fee entries…</p>:!entries.data?.length?<EmptyState>No fee entries for this year and term.</EmptyState>:<div className="overflow-x-auto"><table className="school-table"><thead><tr><th>Student</th><th>Entry</th><th>Amount</th><th>Reference / method</th><th>Date</th>{isAdmin&&<th/>}</tr></thead><tbody>{entries.data.map(e=><tr key={e.id}><td className="font-bold">{name(e.student_id)}</td><td className="capitalize">{e.kind}</td><td className="font-bold whitespace-nowrap">{money(e.amount)}</td><td>{e.reference}<p className="text-xs text-muted-foreground">{e.method}</p></td><td className="whitespace-nowrap">{new Date(e.created_at).toLocaleDateString()}</td>{isAdmin&&<td><Button variant="ghost" size="icon" title="Remove entry" aria-label={`Remove entry ${e.reference}`} onClick={()=>remove(e.id)}><Trash2 className="h-4 w-4 text-destructive"/></Button></td>}</tr>)}</tbody></table></div>}
    </Section>
    <Section title="Student balances"><Input aria-label="Search fee balances" placeholder="Search name or admission number" className="mb-4 max-w-md" value={search} onChange={e=>setSearch(e.target.value)}/><div className="overflow-x-auto"><table className="school-table"><thead><tr><th>Student</th><th>Class</th><th>Charged</th><th>Paid</th><th>Balance</th></tr></thead><tbody>{students.filter(s=>student==='all'||s.id===student).map(s=>{const sum=feeSummary((entries.data??[]).filter(e=>e.student_id===s.id));return <tr key={s.id}><td>{s.full_name}<p className="text-xs text-muted-foreground">{s.admission_number}</p></td><td>{s.class} {s.stream}</td><td>{money(sum.charges)}</td><td>{money(sum.payments)}</td><td className="font-bold">{sum.charges||sum.payments?money(sum.balance):'Not invoiced'}</td></tr>;})}</tbody></table></div></Section>
    <Dialog open={open} onOpenChange={setOpen}><DialogContent><DialogHeader><DialogTitle>Record fee entry</DialogTitle></DialogHeader><form className="space-y-4" onSubmit={e=>{e.preventDefault();save();}}><Choice label="Student" value={payStudent} onChange={setPayStudent} options={(directory.data?.students??[]).map(s=>({value:s.id,label:`${s.full_name} · ${s.admission_number}`}))}/><Choice label="Entry type" value={kind} onChange={setKind} options={[{value:'payment',label:'Payment received'},{value:'charge',label:'Fee charge'}]}/><label className="block text-sm font-semibold">Amount (UGX)<Input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)} className="mt-1"/></label><label className="block text-sm font-semibold">Reference<Input required maxLength={100} value={reference} onChange={e=>setReference(e.target.value)} className="mt-1"/></label>{kind==='payment'&&<Choice label="Payment method" value={method} onChange={setMethod} options={['Cash','Bank','Mobile money'].map(m=>({value:m,label:m}))}/>}<Button type="submit" disabled={saving||!payStudent} className="w-full">{saving?'Recording…':'Record entry'}</Button></form></DialogContent></Dialog>
  </div></PortalShell>;
}