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

    const systemPrompt = `You are a financial news analyst AI. Provide a concise summary of recent news for "${stockSymbol}" stock and analyze the sentiment.
    
    Return ONLY a JSON object with this exact structure:
    {
      "summary": "Brief summary of recent news and events",
      "sentiment_score": -1 to 1 (negative to positive),
      "sentiment_label": "positive/negative/neutral",
      "key_points": ["point1", "point2", "point3"]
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
          { role: 'user', content: `Summarize news and sentiment for ${stockSymbol}` }
        ],
      }),
    });

    if (!aiResponse.ok) {
      const error = await aiResponse.text();
      console.error('AI API error:', error);
      throw new Error('Failed to get news summary');
    }

    const aiData = await aiResponse.json();
    let content = aiData.choices[0].message.content.trim();
    // Remove markdown code blocks if present
    if (content.startsWith('```json')) {
      content = content.slice(7, -3).trim();
    } else if (content.startsWith('```')) {
      content = content.slice(3, -3).trim();
    }
    const newsData = JSON.parse(content);

    // Store in database
    await supabase.from('stock_news').insert({
      user_id: user.id,
      stock_symbol: stockSymbol,
      news_summary: newsData.summary,
      sentiment_score: newsData.sentiment_score,
      sentiment_label: newsData.sentiment_label,
      source_data: newsData
    });

    return new Response(JSON.stringify(newsData), {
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
