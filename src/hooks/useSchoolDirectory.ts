import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export function useSchoolDirectory() {
  const { user } = useAuth();
  return useQuery({ queryKey: ['school-directory', user?.id], enabled: !!user, queryFn: async () => {
    const students = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase.from('profiles').select('id,full_name,admission_number,level,class,stream').order('id').range(offset, offset + 999);
      if (error) throw error;
      students.push(...(data ?? []));
      if (!data || data.length < 1000) break;
    }
    const { data: years, error } = await supabase.from('academic_years').select('id,name,is_current').order('start_date', { ascending: false });
    if (error) throw error;
    return { students: students.sort((a,b) => a.full_name.localeCompare(b.full_name)), years: years ?? [] };
  }});
}