import { useSession } from '@/context/SessionContext';
import { getUserBoards, getUserRoutes, getSends } from '@/api/queries';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMemo, useState } from 'react';

export default function ClimbPage() {
  const { session } = useSession();
  const user = session?.user;
  const [boardFilter, setBoardFilter] = useState<string>('all');

  const {
    data: userRoutes = [],
    isLoading,
    isError,
    error
  } = useQuery({
    queryKey: ['routes', user?.id],

    queryFn: () => getUserRoutes(),

    enabled: !!user?.id,
  });

  const {
    data: userBoards = [],
  } = useQuery({
    queryKey: ['boards', user?.id],
    queryFn: () => getUserBoards(),
    enabled: !!user?.id,
  });

  const {
    data: sends = [],
  } = useQuery({
    queryKey: ['sends'],
    queryFn: getSends,
    enabled: !!user?.id,
  });

  const sentRouteIds = useMemo(
    () => new Set(sends.map((s) => s.route_id)),
    [sends],
  );

  const boardNameById = useMemo(
    () => new Map(userBoards.map((b) => [b.id, b.name])),
    [userBoards],
  );

  const sortedRoutes = useMemo(() => {
    const filtered =
      boardFilter === 'all'
        ? userRoutes
        : userRoutes.filter((r) => r.board_id === boardFilter);
    return [...filtered].sort((a, b) => {
      const aGrade = parseInt(a.grade?.slice(1) || '-1');
      const bGrade = parseInt(b.grade?.slice(1) || '-1');
      return aGrade - bGrade;
    });
  }, [userRoutes, boardFilter]);

  return (
    <div className="relative h-screen w-full max-w-md mx-auto flex flex-col bg-background">

      <header className="sticky top-0 z-10 bg-slate-800 text-white border-b px-6 py-5 shadow-md">
        <h1 className="text-3xl font-bold tracking-tight">Your Climbs</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-6 space-y-4 pb-24 md:pb-6">
        {userBoards.length > 0 && (
          <Select value={boardFilter} onValueChange={setBoardFilter}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Filter by board" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All boards</SelectItem>
              {userBoards.map((board) => (
                <SelectItem key={board.id} value={board.id}>
                  {board.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : isError ? (
          <div className="p-4 border border-red-500/50 bg-red-500/10 rounded-lg text-center text-red-500">
            <p className="font-semibold">Failed to load climbs.</p>
            <p className="text-sm opacity-80">{error?.message}</p>
          </div>
        ) : userRoutes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4">
            <p className="text-muted-foreground">
              No routes found. Tap the + to create your first climb!
            </p>
          </div>
        ) : sortedRoutes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4">
            <p className="text-muted-foreground">
              No climbs on this board yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {sortedRoutes.map((route) => (
              <Link
                key={route.id}
                to={`/climb/${route.board_id}/${route.id}`}
                className="block group"
              >
                <div className="p-4 border rounded-lg flex items-center justify-between bg-card hover:border-primary/50 hover:bg-accent transition-all shadow-sm">
                  <div className="flex flex-col min-w-0">
                    <span className="flex items-center gap-2 font-semibold text-card-foreground group-hover:text-accent-foreground truncate">
                      {route.name}
                      {sentRouteIds.has(route.id) && (
                        <CheckCircle2 className="size-4 text-emerald-500 shrink-0" aria-label="Sent" />
                      )}
                    </span>
                    {route.board_id && (
                      <span className="text-xs text-muted-foreground truncate">
                        {boardNameById.get(route.board_id) ?? 'Unknown board'}
                      </span>
                    )}
                  </div>
                  {route.grade && (
                    <span className="text-sm font-medium bg-secondary text-secondary-foreground px-2.5 py-1 rounded-md">
                      {route.grade}
                    </span>
                  )}

                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}