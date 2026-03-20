import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface BiometricData {
  temperatura: number;
  humedad: number;
  presion: number;
  timestamp: number;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get authorization header
    const authHeader = req.headers.get("Authorization");
    
    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Parse body
    const body: BiometricData = await req.json();

    // Validate data
    if (typeof body.temperatura !== 'number' || 
        typeof body.humedad !== 'number' || 
        typeof body.presion !== 'number') {
      return new Response(
        JSON.stringify({ error: "Invalid data format" }),
        { 
          status: 400, 
          headers: { ...corsHeaders, "Content-Type": "application/json" } 
        }
      );
    }

    // Get user from token if available
    let userId: string | null = null;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.replace("Bearer ", "");
      try {
        const { data: { user }, error } = await supabase.auth.getUser(token);
        if (!error && user) {
          userId = user.id;
        }
      } catch {
        // Continue without user ID
      }
    }

    // Log the biometric data
    console.log("Biometric data received:", {
      ...body,
      userId,
      receivedAt: new Date().toISOString(),
    });

    // Store in database if user is authenticated
    if (userId) {
      const { error: insertError } = await supabase
        .from('vital_logs')
        .insert({
          user_id: userId,
          temperature: body.temperatura,
          notes: JSON.stringify({
            humedad: body.humedad,
            presion: body.presion,
            source: 'bluetooth_prosthesis',
          }),
          logged_at: new Date(body.timestamp).toISOString(),
        });

      if (insertError) {
        console.error("Error storing biometric data:", insertError);
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Data received successfully",
        timestamp: Date.now(),
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("Error processing biometric data:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
