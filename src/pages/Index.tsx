import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User, Session } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, MessageSquare } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { Navbar } from "@/components/navbar/Navbar";
import AddStockForm from "@/components/AddStockForm";
import StockCard from "@/components/StockCard";
import AIStockChat from "@/components/AIStockChat";
import { AIFeaturesPanel } from "@/components/AIFeaturesPanel";
import { StockAlerts } from "@/components/StockAlerts";
import { DashboardOverview } from "@/components/DashboardOverview";
import { RecentActivity } from "@/components/RecentActivity";

interface Stock {
  id: string;
  symbol: string;
  quantity: number;
  price: number;
  created_at: string;
}

interface HistoryItem {
  id: string;
  stock_symbol: string;
  action: string;
  created_at: string;
}

const Index = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [recentHistory, setRecentHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAIChat, setShowAIChat] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        navigate("/auth");
      } else {
        setTimeout(() => {
          fetchStocks();
          fetchRecentHistory();
        }, 0);
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (!session) {
        navigate("/auth");
      } else {
        fetchStocks();
        fetchRecentHistory();
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchStocks = async () => {
    try {
      const { data, error } = await supabase
        .from("stocks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setStocks(data || []);
    } catch (error: any) {
      toast({
        title: "Error loading stocks",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchRecentHistory = async () => {
    try {
      const { data, error } = await supabase
        .from("stock_history")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;
      setRecentHistory(data || []);
    } catch (error: any) {
      console.error("Error loading recent history:", error);
    }
  };

  const handleAddStock = async (symbol: string, quantity: number, price: number) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from("stocks")
        .insert([{ symbol, quantity, price, user_id: user.id }]);

      if (error) {
        if (error.message.includes("duplicate key")) {
          toast({
            title: "Stock already exists",
            description: `${symbol} is already in your watchlist`,
            variant: "destructive",
          });
        } else {
          throw error;
        }
      } else {
        toast({
          title: "Stock added!",
          description: `${symbol} has been added to your watchlist`,
        });
        fetchStocks();
      }
    } catch (error: any) {
      toast({
        title: "Error adding stock",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteStock = async (id: string) => {
    try {
      const { error } = await supabase
        .from("stocks")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Stock removed",
        description: "Stock has been removed from your watchlist",
      });
      fetchStocks();
    } catch (error: any) {
      toast({
        title: "Error removing stock",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleClearAll = async () => {
    if (!user) return;
    
    if (!confirm(`Are you sure you want to remove all ${stocks.length} stocks from your watchlist?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from("stocks")
        .delete()
        .eq("user_id", user.id);

      if (error) throw error;

      toast({
        title: "Watchlist cleared",
        description: "All stocks have been removed from your watchlist",
      });
      fetchStocks();
    } catch (error: any) {
      toast({
        title: "Error clearing watchlist",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-pulse">
            <TrendingUp className="w-12 h-12 text-primary mx-auto mb-4" />
            <p className="text-muted-foreground">Loading your watchlist...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full min-h-screen">
      <AppSidebar onAIChatToggle={() => setShowAIChat(!showAIChat)} />
      
      <div className="flex-1 flex flex-col w-full">
        <Navbar subtitle={user?.email} />

        <main className="flex-1 bg-gradient-to-br from-background via-accent/10 to-background">
          <div className="container mx-auto px-4 py-8">
            <div className="max-w-6xl mx-auto space-y-8">
              <DashboardOverview 
                totalStocks={stocks.length} 
                activeAlerts={3} 
                portfolioValue={stocks.reduce((sum, stock) => sum + (stock.quantity * stock.price), 0)}
              />
              
              <div className="grid lg:grid-cols-[1fr,350px] gap-8">
                <div className="space-y-8">
                  <RecentActivity activities={recentHistory} />
                </div>

                <div className="lg:sticky lg:top-24 h-fit space-y-4">
                  <AIFeaturesPanel />
                  <StockAlerts />
                </div>
              </div>
            </div>
          </div>
        </main>

        {showAIChat && <AIStockChat onClose={() => setShowAIChat(false)} />}
      </div>
    </div>
  );
};

export default Index;
