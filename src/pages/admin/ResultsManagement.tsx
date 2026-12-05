import { useEffect, useState } from 'react';
import { format, isPast } from 'date-fns';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { levelLabel } from '@/lib/grading';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/use-toast';
import {
  ArrowLeft,
  Search,
  GraduationCap,
  Send,

} from 'lucide-react';
import { PortalShell } from '@/components/PortalShell';

interface ResultWithStudent {
  id: string;
  student_id: string;
  term: string;
  total: number;
  grade: string;
  position: number | null;
  created_at: string;
  expires_at: string | null;
  is_published: boolean;
  profiles: {
    full_name: string;
    email: string;
    class: string | null;
    level: string | null;
  };
  academic_years: {
    name: string;
  };
}


export default function ResultsManagement() {
  const [results, setResults] = useState<ResultWithStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchResults();
  }, []);

  const fetchResults = async () => {
    try {
      const { data, error } = await supabase
        .from('results')
        .select(`
          id,
          student_id,
          term,
          total,
          grade,
          position,
          created_at,
          expires_at,
          is_published,

          profiles!inner (
            full_name,
            email,
            class,
            level
          ),
          academic_years!inner (
            name
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setResults((data as unknown as ResultWithStudent[]) || []);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const publishResults = async (ids: string[]) => {
    if (ids.length === 0) {
      toast({ title: 'Nothing to publish', description: 'All results are already published.' });
      return;
    }
    setPublishing(true);
    try {
      const publishedAt = new Date();
      const { error } = await supabase
        .from('results')
        .update({
          is_published: true,
          published_at: publishedAt.toISOString(),
          expires_at: new Date(publishedAt.getTime() + 24 * 60 * 60 * 1000).toISOString(),
        })
        .in('id', ids);

      if (error) throw error;
      toast({
        title: 'Results published',
        description: `${ids.length} result${ids.length === 1 ? '' : 's'} are now visible to students for 24 hours.`,
      });
      await fetchResults();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message });
    } finally {
      setPublishing(false);
    }
  };


  const getGradeBadgeVariant = (grade: string) => {
    switch (grade) {
      case 'A':
        return 'default';
      case 'B':
        return 'secondary';
      case 'C':
        return 'outline';
      default:
        return 'destructive';
    }
  };

  const filteredResults = results.filter(
    (result) =>
      result.profiles.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      result.profiles.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      result.term.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <PortalShell title="Results Management" subtitle="View and manage student results" backTo="/admin">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
            <CardTitle>All Results</CardTitle>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="default"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
                disabled={publishing || loading}
                onClick={() =>
                  publishResults(filteredResults.filter((r) => !r.is_published).map((r) => r.id))
                }
              >
                <Send className="h-4 w-4 mr-2" />
                Publish results
                {filteredResults.filter((r) => !r.is_published).length > 0 &&
                  ` (${filteredResults.filter((r) => !r.is_published).length})`}
              </Button>

            </div>
          </CardHeader>
          <CardContent>
            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by student name, email, or term..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* Table */}
            {loading ? (
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredResults.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {searchQuery
                  ? 'No results found matching your search.'
                  : 'No results uploaded yet. Upload your first results!'}
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead>Academic Year</TableHead>
                      <TableHead>Term</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Position</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredResults.map((result) => (
                      <TableRow key={result.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{result.profiles.full_name}</p>
                            <p className="text-sm text-muted-foreground">
                              {result.profiles.email}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>{result.profiles.class || '-'}</TableCell>
                        <TableCell>
                          <Badge variant={result.profiles.level === 'A' ? 'default' : 'secondary'}>
                            {levelLabel(result.profiles.level === 'A' ? 'A' : 'O')}
                          </Badge>
                        </TableCell>
                        <TableCell>{result.academic_years.name}</TableCell>
                        <TableCell>{result.term}</TableCell>
                        <TableCell className="font-semibold">{result.total}</TableCell>
                        <TableCell>
                          <Badge variant={getGradeBadgeVariant(result.grade)}>
                            {result.grade}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {!result.is_published ? (
                            <Badge variant="outline">Not published</Badge>
                          ) : result.expires_at && isPast(new Date(result.expires_at)) ? (
                            <Badge variant="destructive">Expired</Badge>
                          ) : (
                            <Badge variant="secondary">Published</Badge>
                          )}
                        </TableCell>
                        <TableCell>{result.position || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {!result.is_published && (
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={publishing}
                                onClick={() => publishResults([result.id])}
                              >
                                <Send className="h-4 w-4 mr-1" />
                                Publish
                              </Button>
                            )}
                          </div>
                        </TableCell>

                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      
    </PortalShell>
  );
}
