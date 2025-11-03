import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Clock, TrendingUp, Trash2 } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { Navbar } from "@/components/navbar/Navbar";

interface HistoryItem {
  id: string;
  stock_symbol: string;
  action: string;
  created_at: string;
  quantity?: number;
  price?: number;
}

const History = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
      } else {
        fetchHistory(session.user.id);
      }
    };
    checkAuth();
  }, [navigate]);

  const fetchHistory = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from("stock_history")
        .select("*")
        .eq("user_id", userId) // ✅ fetch only current user's history
        .order("created_at", { ascending: false });

      if (error) throw error;

      // ✅ Remove duplicate entries (same stock_symbol + action)
      const uniqueData = Array.from(
        new Map(
          (data || []).map((item) => [
            `${item.stock_symbol}-${item.action}`,
            item,
          ])
        ).values()
      );

      setHistory(uniqueData);
    } catch (error: any) {
      toast({
        title: "Error loading history",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return {
      date: date.toLocaleDateString(),
      time: date.toLocaleTimeString(),
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-center">
          <Clock className="w-12 h-12 text-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full min-h-screen">
      <AppSidebar />
      <div className="flex-1">
        <Navbar
          title="Stock History"
          icon={
            <div className="p-2 bg-primary rounded-lg">
              <Clock className="w-6 h-6 text-primary-foreground" />
            </div>
          }
        />
        <main className="bg-gradient-to-br from-background via-accent/10 to-background p-8">
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle>Activity Log</CardTitle>
                <CardDescription>
                  Complete history of stock additions and deletions
                </CardDescription>
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <div className="text-center py-12">
                    <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No activity yet</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Action</TableHead>
                        <TableHead>Symbol</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead className="text-right">Price (₹)</TableHead>
                        <TableHead>Date & Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {history.map((item) => {
                        const { date, time } = formatDateTime(item.created_at);
                        return (
                          <TableRow key={item.id}>
                            <TableCell>
                              <div
                                className={`p-2 rounded-lg inline-flex ${
                                  item.action === "added"
                                    ? "bg-secondary/20 text-secondary"
                                    : "bg-destructive/20 text-destructive"
                                }`}
                              >
                                {item.action === "added" ? (
                                  <TrendingUp className="w-4 h-4" />
                                ) : (
                                  <Trash2 className="w-4 h-4" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="font-semibold">
                              {item.stock_symbol}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  item.action === "added"
                                    ? "default"
                                    : "destructive"
                                }
                              >
                                {item.action}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {item.quantity || "-"}
                            </TableCell>
                            <TableCell className="text-right">
                              {item.price
                                ? `₹${item.price.toLocaleString("en-IN")}`
                                : "-"}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {date} at {time}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
};

export default History;
