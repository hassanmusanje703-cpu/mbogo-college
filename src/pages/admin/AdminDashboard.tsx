import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import {
  GraduationCap,
  Users,
  FileText,
  TrendingUp,
  LogOut,
  UserPlus,
  Settings,
  BarChart3,
  Calendar,
  BookOpen,
} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

interface DashboardStats {
  totalStudents: number;
  totalResults: number;
  currentAcademicYear: string;
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    totalStudents: 0,
    totalResults: 0,
    currentAcademicYear: '',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Get total students (profiles with student role)
      const { count: studentCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Get total results
      const { count: resultsCount } = await supabase
        .from('results')
        .select('*', { count: 'exact', head: true });

      // Get current academic year
      const { data: academicYear } = await supabase
        .from('academic_years')
        .select('name')
        .eq('is_current', true)
        .single();

      setStats({
        totalStudents: studentCount || 0,
        totalResults: resultsCount || 0,
        currentAcademicYear: academicYear?.name || 'Not Set',
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: 'Logged Out',
        description: 'You have been logged out successfully.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    }
  };

  const quickActions = [
    {
      title: 'Add Student',
      description: 'Create a new student account',
      icon: UserPlus,
      href: '/admin/students/new',
      color: 'text-primary',
    },
    {
      title: 'View Students',
      description: 'Manage all students',
      icon: Users,
      href: '/admin/students',
      color: 'text-primary',
    },
    {
      title: 'View Results',
      description: 'See all uploaded results',
      icon: FileText,
      href: '/admin/results',
      color: 'text-accent',
    },
  ];

  return (
    <PortalShell title="Admin Dashboard" subtitle="Mbogo College School">
        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-3 mb-8">
          {[
            { label: 'Total Students', value: stats.totalStudents, icon: Users, iconColor: 'text-primary' },
            { label: 'Results Uploaded', value: stats.totalResults, icon: FileText, iconColor: 'text-accent' },
            { label: 'Academic Year', value: stats.currentAcademicYear, icon: Calendar, iconColor: 'text-warning' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 30, rotateX: 15 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              whileHover={{ y: -5, scale: 1.02 }}
              style={{ perspective: 800 }}
            >
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.label}
                  </CardTitle>
                  <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <Skeleton className="h-8 w-20" />
                  ) : (
                    <div className="text-3xl font-bold">{stat.value}</div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Quick Actions */}
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 mb-8">
          {quickActions.map((action, index) => (
            <Link key={action.title} to={action.href}>
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.2 + index * 0.08 }}
                whileHover={{ y: -8, scale: 1.03, rotateY: 5 }}
                whileTap={{ scale: 0.97 }}
                style={{ perspective: 600 }}
              >
                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <CardHeader>
                    <action.icon className={`h-8 w-8 ${action.color}`} />
                    <CardTitle className="text-lg">{action.title}</CardTitle>
                    <CardDescription>{action.description}</CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            </Link>
          ))}
        </div>

        {/* Navigation Links */}
        <h2 className="text-xl font-semibold mb-4">Management</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link to="/admin/teachers">
            <Card className="hover:shadow-lg transition-all cursor-pointer">
              <CardContent className="flex items-center gap-4 pt-6">
                <div className="p-3 rounded-full bg-accent/10">
                  <BookOpen className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-semibold">Teacher Accounts</h3>
                  <p className="text-sm text-muted-foreground">
                    Create teacher logins and assign subjects
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/students">
            <Card className="hover:shadow-lg transition-all cursor-pointer">
              <CardContent className="flex items-center gap-4 pt-6">
                <div className="p-3 rounded-full bg-primary/10">
                  <Users className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Student Management</h3>
                  <p className="text-sm text-muted-foreground">
                    Add, edit, and manage student accounts
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/results">
            <Card className="hover:shadow-lg transition-all cursor-pointer">
              <CardContent className="flex items-center gap-4 pt-6">
                <div className="p-3 rounded-full bg-accent/10">
                  <BarChart3 className="h-6 w-6 text-accent" />
                </div>
                <div>
                  <h3 className="font-semibold">Results Management</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload and manage student results
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link to="/admin/settings">
            <Card className="hover:shadow-lg transition-all cursor-pointer">
              <CardContent className="flex items-center gap-4 pt-6">
                <div className="p-3 rounded-full bg-warning/10">
                  <Settings className="h-6 w-6 text-warning" />
                </div>
                <div>
                  <h3 className="font-semibold">Settings</h3>
                  <p className="text-sm text-muted-foreground">
                    Configure academic years and subjects
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      
    </PortalShell>
  );
}
