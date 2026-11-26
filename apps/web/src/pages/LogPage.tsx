import { useSession } from '@/context/SessionContext';
import { getSends, deleteSend } from '@/api/queries';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Trash2, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

export default function LogPage() {
  const { session } = useSession();
  const user = session?.user;
  const queryClient = useQueryClient();
  const [selectedRoute, setSelectedRoute] = useState<string | null>(null);
  const {
    data: sends = [],
    isLoading,
    isError,
    error
  } = useQuery({
    queryKey: ['sends'],
    queryFn: getSends,
    enabled: !!user?.id
  });

  const handleSelectSend = (id: string) => {
    if (id === selectedRoute) {
      setSelectedRoute(null);
      return;
    }
    setSelectedRoute(id);
  }
  const deleteSendMutation = useMutation({
    mutationFn: (sendId: string) => deleteSend(sendId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sends'] });
    },
    onError: () => toast.error('Failed to remove send'),
  });

  return (
    <div className="relative h-screen w-full max-w-md mx-auto flex flex-col bg-background">

      <header className="sticky top-0 z-10 bg-slate-800 text-white border-b px-6 py-5 shadow-md">
        <h1 className="text-3xl font-bold tracking-tight">Send Log</h1>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 pb-24 md:pb-6">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="p-4 border border-red-500/50 bg-red-500/10 rounded-lg text-center text-red-500">
            <p className="font-semibold">Failed to load sends.</p>
            <p className="text-sm opacity-80">{error?.message}</p>
          </div>
        ) : sends.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4">
            <Trophy className="w-8 h-8 text-muted-foreground mb-3" />
            <p className="text-muted-foreground">
              No sends logged yet. Open a climb and tap the green check to log one!
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sends.map((send) => (
              <div
                key={send.id}
                className="p-4 border rounded-lg flex items-center justify-between gap-3 bg-card shadow-sm"
                onClick={() => handleSelectSend(send.id)}
              >
                <div className="flex flex-col min-w-0 flex-1 group">
                  <span className="font-semibold text-card-foreground group-hover:text-accent-foreground truncate">
                    {send.route_name}
                  </span>
                  <span className="text-xs text-muted-foreground truncate">
                    {[
                      send.board_name ?? 'Unknown board',
                      new Date(send.sent_at).toLocaleDateString(),
                    ].filter(Boolean).join(' · ')}
                  </span>
                  {send.attempts !== null &&
                    <span className="text-xs text-muted-foreground truncate">
                      {send.attempts} attempt{send.attempts === 1 ? '' : 's'}
                    </span>
                  }
                </div>

                {send.grade && (
                  <span className="text-sm font-medium bg-secondary text-secondary-foreground px-2.5 py-1 rounded-md">
                    {send.grade}
                  </span>
                )}

                {selectedRoute === send.id &&
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-red-500 hover:text-red-400 hover:bg-red-500/10 shrink-0"
                    onClick={() => deleteSendMutation.mutate(send.id)}
                    disabled={deleteSendMutation.isPending}
                    aria-label="Remove send"
                    title="Remove send"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
