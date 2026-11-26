import { Link, useNavigate } from "react-router-dom";
import { useSession } from "../context/SessionContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LogOut, Mountain, LayoutDashboard, Activity } from "lucide-react";

const ProtectedPage = () => {
  const { session, signOutUser } = useSession();
  const navigate = useNavigate();

  const firstName = session?.user?.user_metadata?.first_name
    || session?.user?.email?.split('@')[0]
    || "Climber";

  return (
    <div className="relative min-h-screen w-full max-w-md mx-auto flex flex-col bg-background">

      <header className="sticky top-0 z-10 bg-slate-800  border-b px-5 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2 text-white">
          <Mountain className="w-6 h-6" />
          <h1 className="text-xl font-bold tracking-tight">Garage Grind</h1>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-white hover:text-destructive"
          onClick={() => signOutUser().then(() => navigate("/"))}
          title="Sign Out"
        >
          <LogOut className="w-5 h-5" />
        </Button>
      </header>

      <main className="flex-1 overflow-y-auto p-5 space-y-8 pb-24">

        {/* Welcome Section */}
        <section>
          <h2 className="text-3xl font-bold tracking-tight">Welcome back,</h2>
          <h2 className="text-3xl font-bold text-primary">{firstName}</h2>
        </section>

        {/* Quick Actions Grid */}
        <section className="space-y-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Quick Actions</h3>

          <div className="grid grid-cols-2 gap-3">
            <Link to="/routes" className="block group">
              <Card className="h-full hover:border-primary/50 hover:bg-accent transition-all">
                <CardContent className="p-5 flex flex-col items-center justify-center text-center gap-3">
                  <div className="p-3 bg-primary/10 rounded-full text-primary group-hover:scale-110 transition-transform">
                    <Activity className="w-6 h-6" />
                  </div>
                  <span className="font-semibold text-sm">My Climbs</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/boards" className="block group">
              <Card className="h-full hover:border-primary/50 hover:bg-accent transition-all">
                <CardContent className="p-5 flex flex-col items-center justify-center text-center gap-3">
                  <div className="p-3 bg-secondary rounded-full text-secondary-foreground group-hover:scale-110 transition-transform">
                    <LayoutDashboard className="w-6 h-6" />
                  </div>
                  <span className="font-semibold text-sm">Manage Boards</span>
                </CardContent>
              </Card>
            </Link>
          </div>
        </section>

      </main>
    </div>
  );
};

export default ProtectedPage;