import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface StockRecommendation {
  symbol: string;
  name: string;
  sector: string;
}

const POPULAR_STOCKS: StockRecommendation[] = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy" },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT" },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking" },
  { symbol: "INFY", name: "Infosys", sector: "IT" },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking" },
  { symbol: "ITC", name: "ITC Limited", sector: "FMCG" },
  { symbol: "SBIN", name: "State Bank of India", sector: "Banking" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom" },
  { symbol: "WIPRO", name: "Wipro", sector: "IT" },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Banking" },
];

export const useStockRecommendations = () => {
  const [recommendations, setRecommendations] = useState<StockRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  const getRecommendations = async (query: string = "") => {
    setLoading(true);
    try {
      if (!query) {
        setRecommendations(POPULAR_STOCKS.slice(0, 5));
        return;
      }

      const filtered = POPULAR_STOCKS.filter(
        stock =>
          stock.symbol.toLowerCase().includes(query.toLowerCase()) ||
          stock.name.toLowerCase().includes(query.toLowerCase()) ||
          stock.sector.toLowerCase().includes(query.toLowerCase())
      );

      setRecommendations(filtered.slice(0, 5));
    } catch (error) {
      console.error("Error getting recommendations:", error);
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  };

  return { recommendations, loading, getRecommendations };
};
