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
    const { stockSymbol } = await req.json();
    
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('No authorization header');

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) throw new Error('LOVABLE_API_KEY not configured');

    const systemPrompt = `You are a stock market analyst AI. Analyze the stock "${stockSymbol}" and provide:
    1. Short-term trend (1-7 days)
    2. Medium-term trend (1-3 months)
    3. Long-term trend (6-12 months)
    4. Confidence level for each prediction
    5. Key factors affecting the trends
    
    Return ONLY a JSON object with this exact structure:
    {
      "short_term": {"direction": "up/down/neutral", "confidence": 0-100, "reasoning": "..."},
      "medium_term": {"direction": "up/down/neutral", "confidence": 0-100, "reasoning": "..."},
      "long_term": {"direction": "up/down/neutral", "confidence": 0-100, "reasoning": "..."},
      "key_factors": ["factor1", "factor2", "factor3"]
    }`;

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
          { role: 'user', content: `Analyze ${stockSymbol} stock trends` }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const error = await aiResponse.text();
      console.error('AI API error:', error);
      throw new Error('Failed to get AI prediction');
    }

    const aiData = await aiResponse.json();
    let content = aiData.choices[0].message.content;
    
    // Remove markdown code blocks if present
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    const prediction = JSON.parse(content);

    // Store predictions in database
    const predictions = [
      {
        user_id: user.id,
        stock_symbol: stockSymbol,
        prediction_type: 'short_term',
        prediction_data: prediction.short_term
      },
      {
        user_id: user.id,
        stock_symbol: stockSymbol,
        prediction_type: 'medium_term',
        prediction_data: prediction.medium_term
      },
      {
        user_id: user.id,
        stock_symbol: stockSymbol,
        prediction_type: 'long_term',
        prediction_data: prediction.long_term
      }
    ];

    await supabase.from('stock_predictions').insert(predictions);

    return new Response(JSON.stringify(prediction), {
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
