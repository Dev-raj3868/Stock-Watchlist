-- Add quantity and price columns to stock_history table
ALTER TABLE public.stock_history 
ADD COLUMN IF NOT EXISTS quantity integer,
ADD COLUMN IF NOT EXISTS price numeric;

-- Update the trigger function to log quantity and price
CREATE OR REPLACE FUNCTION public.log_stock_operation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO public.stock_history (user_id, stock_symbol, action, quantity, price)
    VALUES (NEW.user_id, NEW.symbol, 'added', NEW.quantity, NEW.price);
    RETURN NEW;
  ELSIF (TG_OP = 'DELETE') THEN
    INSERT INTO public.stock_history (user_id, stock_symbol, action, quantity, price)
    VALUES (OLD.user_id, OLD.symbol, 'deleted', OLD.quantity, OLD.price);
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$function$;