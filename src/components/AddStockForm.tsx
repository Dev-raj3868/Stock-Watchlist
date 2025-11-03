import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Search } from "lucide-react";
import { z } from "zod";

const stockSchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1, { message: "Stock symbol is required" })
    .max(5, { message: "Stock symbol must be 1-5 characters" })
    .regex(/^[A-Z]+$/, { message: "Stock symbol must be uppercase letters only" }),
  quantity: z.number().min(1, { message: "Quantity must be at least 1" }),
  price: z.number().min(0, { message: "Price must be positive" }),
});

interface AddStockFormProps {
  onAdd: (symbol: string, quantity: number, price: number) => Promise<void>;
}

const AddStockForm = ({ onAdd }: AddStockFormProps) => {
  const [symbol, setSymbol] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [price, setPrice] = useState("");
  const [error, setError] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const validatedData = stockSchema.parse({ 
        symbol: symbol.toUpperCase(),
        quantity: parseInt(quantity),
        price: parseFloat(price)
      });
      setIsAdding(true);
      await onAdd(validatedData.symbol, validatedData.quantity, validatedData.price);
      setSymbol("");
      setQuantity("1");
      setPrice("");
    } catch (err) {
      if (err instanceof z.ZodError) {
        setError(err.errors[0].message);
      }
    } finally {
      setIsAdding(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.toUpperCase();
    setSymbol(value);
    setError("");
  };

  return (
    <Card className="shadow-[var(--shadow-card)]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Plus className="w-5 h-5 text-secondary" />
          Add Stock
        </CardTitle>
        <CardDescription>
          Enter stock details to add to your watchlist
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Stock Symbol</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search stock symbol (e.g. AAPL, MSFT, TCS)"
                value={symbol}
                onChange={handleInputChange}
                maxLength={5}
                className={`pl-10 ${error ? "border-destructive" : ""}`}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Quantity</label>
              <Input
                type="number"
                placeholder="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Price (₹)</label>
              <Input
                type="number"
                placeholder="0.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                min="0"
                step="0.01"
              />
            </div>
          </div>
          {error && (
            <p className="text-sm text-destructive font-medium">{error}</p>
          )}
          <Button type="submit" disabled={isAdding || !symbol || !price} className="w-full">
            {isAdding ? "Adding..." : "Add to Watchlist"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AddStockForm;
