import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp } from "lucide-react";
import { AuthForm } from "@/components/auth/AuthForm";
import authBackground from "@/assets/auth-background.jpg";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate("/");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        navigate("/");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden p-4">
      {/* Background with parallax effect */}
      <div 
        className="absolute inset-0 bg-cover bg-center bg-no-repeat animate-[zoom-in_20s_ease-in-out_infinite_alternate]"
        style={{ 
          backgroundImage: `url(${authBackground})`,
          animation: 'zoom-in 20s ease-in-out infinite alternate'
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/75 to-secondary/80" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,rgba(255,255,255,0.15),transparent_50%)] animate-pulse" 
        style={{ animationDuration: '8s' }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_50%,rgba(255,255,255,0.1),transparent_50%)] animate-pulse" 
        style={{ animationDuration: '6s', animationDelay: '1s' }}
      />
      <Card className="w-full max-w-md shadow-[var(--shadow-hover)] relative z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-2">
            <div className="p-3 bg-secondary/10 rounded-full">
              <TrendingUp className="w-10 h-10 text-secondary" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">Stock Watchlist</CardTitle>
          <CardDescription>
            {isForgotPassword 
              ? "Reset your password" 
              : isLogin 
              ? "Sign in to manage your stocks" 
              : "Create an account to get started"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            isLogin={isLogin}
            isForgotPassword={isForgotPassword}
            onToggleMode={() => setIsLogin(!isLogin)}
            onToggleForgotPassword={() => setIsForgotPassword(!isForgotPassword)}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;