import { Link, useLocation } from "wouter";
import { Activity, BarChart3, Clock, AlertTriangle, Plus, Zap, LayoutDashboard } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Historical", href: "/historical", icon: Clock },
    { name: "Predictions", href: "/predictions", icon: BarChart3 },
    { name: "Trends", href: "/trends", icon: Activity },
    { name: "Anomalies", href: "/anomalies", icon: AlertTriangle },
  ];

  return (
    <div className="flex h-screen bg-background text-foreground font-mono">
      <div className="w-64 border-r border-border bg-card flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-border">
          <Zap className="w-6 h-6 text-primary mr-2" />
          <span className="font-bold text-lg tracking-wider uppercase text-primary">GridSight</span>
        </div>
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <li key={item.name}>
                  <Link href={item.href}>
                    <div
                      className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors cursor-pointer ${
                        isActive
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <item.icon className="w-4 h-4 mr-3" />
                      {item.name}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="p-4 border-t border-border">
          <Link href="/records/new">
            <div className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md cursor-pointer hover:bg-primary/90 transition-colors uppercase tracking-wider">
              <Plus className="w-4 h-4 mr-2" />
              New Record
            </div>
          </Link>
        </div>
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 border-b border-border bg-card/50 flex items-center px-8 backdrop-blur-sm z-10">
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center">
              <div className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse" />
              System Online
            </div>
            <div className="px-2 py-1 bg-muted rounded text-xs font-mono">NODE-01</div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
