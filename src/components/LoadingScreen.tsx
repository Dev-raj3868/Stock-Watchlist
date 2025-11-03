import { useEffect, useState } from "react";
import { TrendingUp, BarChart3, LineChart } from "lucide-react";
import loadingImage from "@/assets/loading-stocks.png";

const LoadingScreen = () => {
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Don't show loading screen on auth page
    if (window.location.pathname === "/auth") return;
    
    const hasVisited = localStorage.getItem("hasVisitedBefore");
    
    if (!hasVisited) {
      setShow(true);
      setTimeout(() => {
        setShow(false);
        localStorage.setItem("hasVisitedBefore", "true");
      }, 3000);
    }
  }, []);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-[hsl(210,100%,95%)] via-[hsl(200,100%,85%)] to-[hsl(210,100%,30%)]">
      <div className="text-center space-y-8 animate-in fade-in zoom-in duration-700">
        <div className="flex justify-center relative">
          <div className="absolute inset-0 bg-gradient-to-r from-[hsl(200,100%,50%)] to-[hsl(210,100%,35%)] rounded-3xl blur-2xl opacity-40 animate-pulse"></div>
          <div className="relative">
            <img 
              src={loadingImage} 
              alt="Stock Market" 
              className="w-64 h-36 object-contain rounded-2xl animate-float"
            />
          </div>
        </div>
        
        <div className="space-y-4 relative">
          <div className="flex justify-center gap-4 mb-4">
            <TrendingUp className="w-8 h-8 text-[hsl(210,100%,25%)] animate-bounce [animation-delay:-0.3s]" />
            <BarChart3 className="w-8 h-8 text-[hsl(210,100%,25%)] animate-bounce [animation-delay:-0.15s]" />
            <LineChart className="w-8 h-8 text-[hsl(210,100%,25%)] animate-bounce" />
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-[hsl(210,100%,25%)] to-[hsl(200,100%,35%)] bg-clip-text text-transparent">
            Stock Watchlist
          </h1>
          <p className="text-[hsl(210,100%,30%)] text-xl font-medium">Track your investments with AI-powered insights</p>
        </div>
        
        <div className="flex justify-center gap-3">
          <div className="w-4 h-4 bg-[hsl(210,100%,25%)] rounded-full animate-bounce [animation-delay:-0.3s]"></div>
          <div className="w-4 h-4 bg-[hsl(200,100%,35%)] rounded-full animate-bounce [animation-delay:-0.15s]"></div>
          <div className="w-4 h-4 bg-[hsl(210,100%,25%)] rounded-full animate-bounce"></div>
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
