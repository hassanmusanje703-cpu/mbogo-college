import { supabase } from "@/integrations/supabase/client";

export type UserRole = 'admin' | 'student' | 'teacher';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole | null;
}

// Provision user role and profile after signup
async function provisionUser(userId: string, email: string) {
  try {
    const { error } = await supabase.functions.invoke('provision-user', {
      body: { userId, email },
    });
    if (error) {
      console.error('Error provisioning user:', error);
    }
  } catch (err) {
    console.error('Failed to provision user:', err);
  }
}

// signUp removed - students are created by admin via edge function

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  
  if (error) throw error;
  
  // Ensure user is provisioned (in case they signed up before provisioning was added)
  if (data.user) {
    await provisionUser(data.user.id, email);
  }
  
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) return null;

  // Get user role
  const { data: roleData } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .single();

  return {
    id: user.id,
    email: user.email || '',
    role: roleData?.role as UserRole | null,
  };
}

export async function getUserRole(userId: string): Promise<UserRole | null> {
  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .single();

  if (error || !data) return null;
  return data.role as UserRole;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  
  if (error) throw error;
}

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  
  if (error) throw error;
}
