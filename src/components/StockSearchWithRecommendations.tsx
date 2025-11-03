import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, TrendingUp } from "lucide-react";
import { useStockRecommendations } from "@/hooks/useStockRecommendations";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface StockSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSelect?: (symbol: string) => void;
}

export const StockSearchWithRecommendations = ({ value, onChange, onSelect }: StockSearchProps) => {
  const [open, setOpen] = useState(false);
  const { recommendations, loading, getRecommendations } = useStockRecommendations();

  useEffect(() => {
    if (open) {
      getRecommendations(value);
    }
  }, [value, open]);

  const handleSelect = (symbol: string) => {
    onChange(symbol);
    onSelect?.(symbol);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative">
          <Input
            placeholder="Search stock symbol (e.g., AAPL, MSFT)"
            value={value}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            onFocus={() => setOpen(true)}
            className="pr-10"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <div className="p-2">
          <div className="flex items-center gap-2 px-2 py-1 text-sm font-semibold text-muted-foreground">
            <TrendingUp className="h-4 w-4" />
            Recommended Stocks
          </div>
          {loading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Loading recommendations...
            </div>
          ) : recommendations.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No recommendations found
            </div>
          ) : (
            <div className="space-y-1">
              {recommendations.map((stock) => (
                <Button
                  key={stock.symbol}
                  variant="ghost"
                  className="w-full justify-start h-auto py-2"
                  onClick={() => handleSelect(stock.symbol)}
                >
                  <div className="flex flex-col items-start gap-1 w-full">
                    <div className="flex items-center gap-2 w-full">
                      <span className="font-semibold">{stock.symbol}</span>
                      <Badge variant="secondary" className="text-xs">
                        {stock.sector}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{stock.name}</span>
                  </div>
                </Button>
              ))}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
