import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, TrendingUp, Newspaper, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface StockCardProps {
  id: string;
  symbol: string;
  quantity: number;
  price: number;
  createdAt: string;
  onDelete: (id: string) => Promise<void>;
}

const StockCard = ({ id, symbol, quantity, price, createdAt, onDelete }: StockCardProps) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return "Today";
    } else if (diffDays === 1) {
      return "Yesterday";
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const totalValue = quantity * price;

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(id);
    setIsDeleting(false);
  };

  const handleTrendAnalysis = async () => {
    setAiLoading('trend');
    try {
      const { data, error } = await supabase.functions.invoke('analyze-stock-trend', {
        body: { stockSymbol: symbol }
      });
      
      if (error) throw error;
      
      toast({
        title: "Trend Analysis",
        description: `Short-term: ${data.short_term.direction} (${data.short_term.confidence}% confidence)`,
      });
    } catch (error: any) {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setAiLoading(null);
    }
  };

  const handleNewsSummary = async () => {
    setAiLoading('news');
    try {
      const { data, error } = await supabase.functions.invoke('summarize-stock-news', {
        body: { stockSymbol: symbol }
      });
      
      if (error) throw error;
      
      toast({
        title: "News & Sentiment",
        description: `${data.sentiment_label} sentiment: ${data.summary.substring(0, 100)}...`,
      });
    } catch (error: any) {
      toast({
        title: "Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setAiLoading(null);
    }
  };

  return (
    <Card 
      className={cn(
        "group transition-all duration-300",
        "hover:shadow-[var(--shadow-hover)] hover:-translate-y-1",
        "bg-gradient-to-br from-card to-accent/20"
      )}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-secondary/10 rounded-lg">
              <TrendingUp className="w-5 h-5 text-secondary" />
            </div>
            <div>
              <h3 className="text-2xl font-bold tracking-tight">{symbol}</h3>
              <p className="text-xs text-muted-foreground">Added {formatDate(createdAt)}</p>
            </div>
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleTrendAnalysis}
              disabled={aiLoading === 'trend'}
              className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/10"
              title="AI Trend Analysis"
            >
              <Sparkles className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleNewsSummary}
              disabled={aiLoading === 'news'}
              className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/10"
              title="News & Sentiment"
            >
              <Newspaper className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDelete}
              disabled={isDeleting}
              className="opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="w-5 h-5" />
            </Button>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
          <div>
            <p className="text-xs text-muted-foreground">Quantity</p>
            <p className="text-lg font-semibold">{quantity}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Price</p>
            <p className="text-lg font-semibold">₹{price.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Total Value</p>
            <p className="text-lg font-semibold">₹{totalValue.toFixed(2)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StockCard;
