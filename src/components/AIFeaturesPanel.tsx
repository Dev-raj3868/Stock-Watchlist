import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, Newspaper, AlertCircle, BarChart3, Mic } from "lucide-react";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";

export const AIFeaturesPanel = () => {
  const [loading, setLoading] = useState<string | null>(null);
  const [voiceInput, setVoiceInput] = useState("");
  const { toast } = useToast();

  const handleTrendAnalysis = async (symbol: string) => {
    setLoading('trend');
    try {
      const { data, error } = await supabase.functions.invoke('analyze-stock-trend', {
        body: { stockSymbol: symbol }
      });
      
      if (error) throw error;
      
      toast({
        title: "Trend Analysis Complete",
        description: `${symbol}: ${data.short_term.direction} (${data.short_term.confidence}% confidence)`,
      });
    } catch (error: any) {
      toast({
        title: "Analysis Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(null);
    }
  };

  const handleRecommendations = async () => {
    setLoading('recommendations');
    try {
      const { data, error } = await supabase.functions.invoke('get-stock-recommendations');
      
      if (error) throw error;
      
      toast({
        title: "Recommendations Ready",
        description: `Generated ${data.length} stock recommendations`,
      });
    } catch (error: any) {
      toast({
        title: "Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(null);
    }
  };

  const handleNewsSummary = async (symbol: string) => {
    setLoading('news');
    try {
      const { data, error } = await supabase.functions.invoke('summarize-stock-news', {
        body: { stockSymbol: symbol }
      });
      
      if (error) throw error;
      
      toast({
        title: "News Summary",
        description: `${symbol}: ${data.sentiment_label} sentiment (${data.sentiment_score})`,
      });
    } catch (error: any) {
      toast({
        title: "Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(null);
    }
  };

  const handleRiskAnalysis = async () => {
    setLoading('risk');
    try {
      const { data, error } = await supabase.functions.invoke('analyze-portfolio-risk');
      
      if (error) throw error;
      
      toast({
        title: "Risk Analysis Complete",
        description: `Overall risk: ${data.overall_risk} (${data.risk_score}/100)`,
      });
    } catch (error: any) {
      toast({
        title: "Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(null);
    }
  };

  const handleVoiceCommand = async () => {
    if (!voiceInput.trim()) return;
    
    setLoading('voice');
    try {
      const { data, error } = await supabase.functions.invoke('parse-natural-language', {
        body: { text: voiceInput }
      });
      
      if (error) throw error;
      
      toast({
        title: "Voice Command Processed",
        description: `Found ${data.symbols.length} symbols: ${data.symbols.join(', ')}`,
      });
      setVoiceInput("");
    } catch (error: any) {
      toast({
        title: "Failed",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Features
          </CardTitle>
          <CardDescription>
            Advanced AI-powered stock market insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleRecommendations}
              disabled={loading === 'recommendations'}
            >
              <TrendingUp className="mr-2 h-4 w-4" />
              Smart Recommendations
            </Button>

            <Button
              variant="outline"
              className="w-full justify-start"
              onClick={handleRiskAnalysis}
              disabled={loading === 'risk'}
            >
              <BarChart3 className="mr-2 h-4 w-4" />
              Portfolio Risk Analysis
            </Button>
          </div>

          <div className="border-t pt-3 space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder="Try: 'add apple stock' or 'remove tesla'"
                value={voiceInput}
                onChange={(e) => setVoiceInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleVoiceCommand()}
              />
              <Button
                size="icon"
                onClick={handleVoiceCommand}
                disabled={loading === 'voice' || !voiceInput.trim()}
              >
                <Mic className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Natural language stock commands
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Per-Stock AI Tools</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Click the AI icons on individual stock cards to access:
          </p>
          <div className="mt-2 space-y-1 text-sm">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-3 w-3" />
              <span>Trend Prediction</span>
            </div>
            <div className="flex items-center gap-2">
              <Newspaper className="h-3 w-3" />
              <span>News & Sentiment</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
