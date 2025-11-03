import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data: stocks } = await supabase
      .from('stocks')
      .select('symbol')
      .eq('user_id', user.id);

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const systemPrompt = `You are a stock market advisor AI. Based on the user's portfolio: ${stocks?.map(s => s.symbol).join(', ') || 'empty portfolio'}, provide 3-5 smart stock recommendations.
    
    Return ONLY a JSON array with this exact structure:
    [
      {
        "symbol": "STOCK",
        "recommendation": "buy/sell/hold",
        "confidence": 0-100,
        "reasoning": "detailed reasoning",
        "risk_level": "low/medium/high"
      }
    ]`;

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: 'Provide stock recommendations' }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const error = await aiResponse.text();
      console.error('AI API error:', error);
      throw new Error('Failed to get recommendations');
    }

    const aiData = await aiResponse.json();
    let content = aiData.choices[0].message.content.trim();
    // Remove markdown code blocks if present
    if (content.startsWith('```json')) {
      content = content.slice(7, -3).trim();
    } else if (content.startsWith('```')) {
      content = content.slice(3, -3).trim();
    }
    const recommendations = JSON.parse(content);

    // Store recommendations
    const dbRecords = recommendations.map((rec: any) => ({
      user_id: user.id,
      stock_symbol: rec.symbol,
      recommendation_type: rec.recommendation,
      confidence_score: rec.confidence,
      reasoning: rec.reasoning,
      risk_level: rec.risk_level
    }));

    await supabase.from('stock_recommendations').insert(dbRecords);

    return new Response(JSON.stringify(recommendations), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
