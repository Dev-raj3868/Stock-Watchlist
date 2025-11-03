import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, TrendingUp, Trash2 } from "lucide-react";

interface ActivityItem {
  id: string;
  stock_symbol: string;
  action: string;
  created_at: string;
}

interface RecentActivityProps {
  activities: ActivityItem[];
}

export const RecentActivity = ({ activities }: RecentActivityProps) => {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  // Remove duplicates - keep only the latest entry per stock symbol
  const uniqueActivities = activities.reduce((acc: ActivityItem[], current) => {
    const existing = acc.find(item => item.stock_symbol === current.stock_symbol);
    if (!existing) {
      acc.push(current);
    } else if (new Date(current.created_at) > new Date(existing.created_at)) {
      const index = acc.indexOf(existing);
      acc[index] = current;
    }
    return acc;
  }, []);
  
  const recentActivities = uniqueActivities.slice(0, 5);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          <CardTitle>Recent Activity</CardTitle>
        </div>
        <CardDescription>Your latest stock watchlist actions</CardDescription>
      </CardHeader>
      <CardContent>
        {recentActivities.length === 0 ? (
          <div className="text-center py-8">
            <Activity className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No recent activity</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentActivities.map((activity) => (
              <div key={activity.id} className="flex items-center gap-4 pb-4 border-b last:border-0">
                <div className={`p-2 rounded-lg ${activity.action === 'added' ? 'bg-secondary/20 text-secondary' : 'bg-destructive/20 text-destructive'}`}>
                  {activity.action === 'added' ? <TrendingUp className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{activity.stock_symbol}</span>
                    <Badge variant={activity.action === 'added' ? 'default' : 'destructive'} className="text-xs">
                      {activity.action}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatTime(activity.created_at)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
