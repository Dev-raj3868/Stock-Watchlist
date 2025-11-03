
-- Migration: 20251103091708

-- Migration: 20251103083213

-- Migration: 20251103063041

-- Migration: 20251103053239

-- Migration: 20251103050609
-- Create stocks table for watchlist
CREATE TABLE public.stocks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  symbol TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT symbol_format CHECK (symbol ~ '^[A-Z]{1,5}$')
);

-- Enable Row Level Security
ALTER TABLE public.stocks ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own stocks" 
ON public.stocks 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own stocks" 
ON public.stocks 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own stocks" 
ON public.stocks 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create index for better query performance
CREATE INDEX idx_stocks_user_id ON public.stocks(user_id);
CREATE UNIQUE INDEX idx_stocks_user_symbol ON public.stocks(user_id, symbol);


-- Migration: 20251103054333
-- Create profiles table for user information
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  mobile TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Create stock_history table to track all stock operations
CREATE TABLE IF NOT EXISTS public.stock_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('added', 'deleted')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on stock_history
ALTER TABLE public.stock_history ENABLE ROW LEVEL SECURITY;

-- Create policies for stock_history
CREATE POLICY "Users can view their own history"
  ON public.stock_history
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own history"
  ON public.stock_history
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for profiles updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, mobile)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'mobile'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create function to log stock operations
CREATE OR REPLACE FUNCTION public.log_stock_operation()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.stock_history (user_id, stock_symbol, action)
    VALUES (NEW.user_id, NEW.symbol, 'added');
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO public.stock_history (user_id, stock_symbol, action)
    VALUES (OLD.user_id, OLD.symbol, 'deleted');
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger to log stock add/delete operations
DROP TRIGGER IF EXISTS log_stock_add ON public.stocks;
CREATE TRIGGER log_stock_add
  AFTER INSERT ON public.stocks
  FOR EACH ROW
  EXECUTE FUNCTION public.log_stock_operation();

DROP TRIGGER IF EXISTS log_stock_delete ON public.stocks;
CREATE TRIGGER log_stock_delete
  AFTER DELETE ON public.stocks
  FOR EACH ROW
  EXECUTE FUNCTION public.log_stock_operation();

-- Migration: 20251103054344
-- Fix function search path for update_updated_at_column
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Migration: 20251103055244
-- Create stock_predictions table for AI trend predictions
CREATE TABLE public.stock_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  stock_symbol TEXT NOT NULL,
  prediction_type TEXT NOT NULL, -- 'short_term', 'medium_term', 'long_term'
  prediction_data JSONB NOT NULL, -- stores trend data, confidence, analysis
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stock_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own predictions"
ON public.stock_predictions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own predictions"
ON public.stock_predictions FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create stock_alerts table for smart price alerts
CREATE TABLE public.stock_alerts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  stock_symbol TEXT NOT NULL,
  alert_type TEXT NOT NULL, -- 'price_above', 'price_below', 'significant_change'
  target_value DECIMAL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  triggered_at TIMESTAMP WITH TIME ZONE
);

ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own alerts"
ON public.stock_alerts FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create stock_news table for news and sentiment
CREATE TABLE public.stock_news (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  stock_symbol TEXT NOT NULL,
  news_summary TEXT NOT NULL,
  sentiment_score DECIMAL NOT NULL, -- -1 to 1 scale
  sentiment_label TEXT NOT NULL, -- 'positive', 'negative', 'neutral'
  source_data JSONB, -- original news data
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stock_news ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own news"
ON public.stock_news FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own news"
ON public.stock_news FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create stock_recommendations table
CREATE TABLE public.stock_recommendations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  stock_symbol TEXT NOT NULL,
  recommendation_type TEXT NOT NULL, -- 'buy', 'sell', 'hold'
  confidence_score DECIMAL NOT NULL,
  reasoning TEXT NOT NULL,
  risk_level TEXT NOT NULL, -- 'low', 'medium', 'high'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.stock_recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own recommendations"
ON public.stock_recommendations FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own recommendations"
ON public.stock_recommendations FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Create portfolio_insights table
CREATE TABLE public.portfolio_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  insight_type TEXT NOT NULL, -- 'diversification', 'risk_assessment', 'performance', 'suggestions'
  insight_data JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.portfolio_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own insights"
ON public.portfolio_insights FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own insights"
ON public.portfolio_insights FOR INSERT
WITH CHECK (auth.uid() = user_id);


-- Migration: 20251103064934
-- Add DELETE policy for stock_history table
CREATE POLICY "Users can delete their own history"
ON public.stock_history
FOR DELETE
USING (auth.uid() = user_id);

-- Ensure all necessary triggers are in place
DO $$
BEGIN
  -- Check if trigger exists, if not create it
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger 
    WHERE tgname = 'log_stock_operations'
  ) THEN
    CREATE TRIGGER log_stock_operations
    AFTER INSERT OR DELETE ON public.stocks
    FOR EACH ROW
    EXECUTE FUNCTION public.log_stock_operation();
  END IF;
END $$;


-- Migration: 20251103083733
-- Add quantity and price columns to stocks table
ALTER TABLE public.stocks 
ADD COLUMN quantity INTEGER DEFAULT 1,
ADD COLUMN price NUMERIC(10, 2) DEFAULT 0.00;

-- Add comment for documentation
COMMENT ON COLUMN public.stocks.quantity IS 'Number of shares owned';
COMMENT ON COLUMN public.stocks.price IS 'Purchase price per share in rupees';


-- Migration: 20251103092945
-- Create avatars storage bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policies for avatars bucket
CREATE POLICY "Avatar images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'avatars' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Add avatar_url column to profiles if it doesn't exist
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS avatar_url TEXT;
