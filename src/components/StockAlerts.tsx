import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Bell, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Alert {
  id: string;
  stock_symbol: string;
  alert_type: string;
  target_value: number | null;
  is_active: boolean;
  created_at: string;
}

export const StockAlerts = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [newAlert, setNewAlert] = useState({
    symbol: "",
    type: "price_above",
    value: ""
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    const { data, error } = await supabase
      .from('stock_alerts')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setAlerts(data);
    }
  };

  const handleCreateAlert = async () => {
    if (!newAlert.symbol || !newAlert.value) {
      toast({
        title: "Missing fields",
        description: "Please fill all fields",
        variant: "destructive"
      });
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('stock_alerts')
      .insert({
        user_id: user.id,
        stock_symbol: newAlert.symbol.toUpperCase(),
        alert_type: newAlert.type,
        target_value: parseFloat(newAlert.value),
        is_active: true
      });

    if (error) {
      toast({
        title: "Failed to create alert",
        description: error.message,
        variant: "destructive"
      });
    } else {
      toast({
        title: "Alert created",
        description: `You'll be notified when ${newAlert.symbol} hits your target`
      });
      setNewAlert({ symbol: "", type: "price_above", value: "" });
      fetchAlerts();
    }
  };

  const handleDeleteAlert = async (id: string) => {
    const { error } = await supabase
      .from('stock_alerts')
      .delete()
      .eq('id', id);

    if (!error) {
      toast({
        title: "Alert deleted",
        description: "Alert removed successfully"
      });
      fetchAlerts();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Price Alerts
        </CardTitle>
        <CardDescription>
          Get notified when stocks hit your target prices
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-4 gap-2">
          <Input
            placeholder="AAPL"
            value={newAlert.symbol}
            onChange={(e) => setNewAlert({ ...newAlert, symbol: e.target.value.toUpperCase() })}
          />
          <Select
            value={newAlert.type}
            onValueChange={(value) => setNewAlert({ ...newAlert, type: value })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="price_above">Above</SelectItem>
              <SelectItem value="price_below">Below</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="number"
            placeholder="₹100"
            value={newAlert.value}
            onChange={(e) => setNewAlert({ ...newAlert, value: e.target.value })}
          />
          <Button onClick={handleCreateAlert} size="icon">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2">
          {alerts.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No active alerts
            </p>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between p-3 bg-secondary/10 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <Badge variant={alert.is_active ? "default" : "secondary"}>
                    {alert.stock_symbol}
                  </Badge>
                  <span className="text-sm">
                    {alert.alert_type === 'price_above' ? '>' : '<'} ₹{alert.target_value}
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteAlert(alert.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};
