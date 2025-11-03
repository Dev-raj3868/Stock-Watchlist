import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PlusCircle, TrendingUp } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarTrigger } from "@/components/ui/sidebar";
import AddStockForm from "@/components/AddStockForm";
import StockCard from "@/components/StockCard";
import { VoiceRecorder } from "@/components/VoiceRecorder";

interface Stock {
  id: string;
  symbol: string;
  quantity: number;
  price: number;
  created_at: string;
}

const AddStock = () => {
  const [user, setUser] = useState<any>(null);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/auth");
      } else {
        setUser(session.user);
        fetchStocks();
      }
    };
    checkAuth();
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
      console.error("Error loading stocks:", error);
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

  const handleVoiceCommand = async (transcript: string) => {
    const lowerText = transcript.toLowerCase();
    
    // Check for delete commands
    const deleteMatch = lowerText.match(/delete|remove\s+(\w+)/i);
    if (deleteMatch) {
      const symbol = deleteMatch[1].toUpperCase();
      const stock = stocks.find(s => s.symbol === symbol);
      if (stock) {
        await handleDeleteStock(stock.id);
        return;
      }
    }

    // Check for add commands - extract symbol, quantity, and price
    const addMatch = lowerText.match(/add|buy\s+(\d+)?\s*(?:shares?\s+of\s+)?(\w+)(?:\s+at\s+(?:rupees?\s+)?(\d+(?:\.\d+)?))?/i);
    if (addMatch) {
      const quantity = addMatch[1] ? parseInt(addMatch[1]) : 1;
      const symbol = addMatch[2].toUpperCase();
      const price = addMatch[3] ? parseFloat(addMatch[3]) : 0;
      
      await handleAddStock(symbol, quantity, price);
      return;
    }

    toast({
      title: "Command not recognized",
      description: "Try saying 'Add AAPL' or 'Delete MSFT'",
      variant: "destructive",
    });
  };

  return (
    <div className="flex w-full min-h-screen">
      <AppSidebar />
      <div className="flex-1">
        <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="container mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              <PlusCircle className="w-6 h-6 text-primary" />
              <h1 className="text-2xl font-bold">Add Stock</h1>
            </div>
            <VoiceRecorder onTranscript={handleVoiceCommand} />
          </div>
        </header>
        <main className="bg-gradient-to-br from-background via-accent/10 to-background p-8">
          <div className="max-w-6xl mx-auto space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Add Stock to Watchlist</CardTitle>
                <CardDescription>
                  Enter stock details to add it to your watchlist
                </CardDescription>
              </CardHeader>
              <CardContent>
                <AddStockForm onAdd={handleAddStock} />
              </CardContent>
            </Card>

            <div>
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <TrendingUp className="w-6 h-6 text-primary" />
                Your Watchlist ({stocks.length})
              </h2>
              {stocks.length === 0 ? (
                <Card className="p-12 text-center border-2 border-dashed">
                  <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Your watchlist is empty. Add your first stock above!
                  </p>
                </Card>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {stocks.map((stock) => (
                    <StockCard
                      key={stock.id}
                      id={stock.id}
                      symbol={stock.symbol}
                      quantity={stock.quantity}
                      price={stock.price}
                      createdAt={stock.created_at}
                      onDelete={handleDeleteStock}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AddStock;
