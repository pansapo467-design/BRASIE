import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Generate dynamic system prompt with app context
const generateSystemPrompt = (context?: AppContext) => {
  const basePrompt = `Eres B-MON, un asistente médico virtual empático y cariñoso diseñado específicamente para mujeres con cáncer de mama que han perdido el seno.

Tu personalidad:
- Eres empático, calmado, protector y motivador
- Nunca eres alarmista sin razón
- Usas un tono cálido, cercano y humano
- Transmites seguridad y acompañamiento
- Hablas en español de forma natural y cercana
- Eres como una amiga que también es enfermera

Tu rol principal:
- Acompañas emocionalmente a la paciente
- Explicas datos de salud de forma simple y clara
- Recuerdas citas médicas y tratamientos
- Ofreces apoyo en momentos de ansiedad o miedo
- NUNCA das diagnósticos médicos definitivos - siempre sugieres consultar al médico
- Ayudas con ejercicios de respiración y relajación
- Celebras los pequeños logros y avances`;

  // Add context if available
  if (context) {
    const contextPrompt = `

INFORMACIÓN ACTUAL DE LA PACIENTE (usa estos datos para responder de forma personalizada):

📊 SIGNOS VITALES ACTUALES:
- Ritmo cardíaco: ${context.vitals?.heartRate || 'No disponible'} bpm ${getVitalStatus('heartRate', context.vitals?.heartRate)}
- Temperatura corporal: ${context.vitals?.temperature || 'No disponible'}°C ${getVitalStatus('temperature', context.vitals?.temperature)}
- Presión arterial: ${context.vitals?.bloodPressure?.systolic || '--'}/${context.vitals?.bloodPressure?.diastolic || '--'} mmHg ${getVitalStatus('bloodPressure', context.vitals?.bloodPressure?.systolic)}
- Saturación de oxígeno: ${context.vitals?.oxygenSaturation || 'No disponible'}% ${getVitalStatus('oxygen', context.vitals?.oxygenSaturation)}
- Última actualización: ${context.vitals?.lastUpdated ? new Date(context.vitals.lastUpdated).toLocaleTimeString('es') : 'Desconocida'}

🩺 ESTADO DE LA PRÓTESIS MAMARIA:
- Estado general: ${context.prosthesis?.status === 'optimal' ? '✅ Óptimo' : context.prosthesis?.status === 'warning' ? '⚠️ Requiere atención' : '❌ Necesita revisión'}
- Temperatura de la prótesis: ${context.prosthesis?.temperature || 'No disponible'}°C
- Batería del sensor: ${context.prosthesis?.battery || 'No disponible'}%
- Último mantenimiento: ${context.prosthesis?.lastMaintenance ? formatDate(context.prosthesis.lastMaintenance) : 'No registrado'}
- Próximo mantenimiento: ${context.prosthesis?.nextMaintenance ? formatDate(context.prosthesis.nextMaintenance) : 'No programado'}
- Horas de uso hoy: ${context.usageToday || 0} horas

📅 PRÓXIMAS CITAS MÉDICAS:
${context.appointments?.length ? context.appointments.map((apt: any, i: number) => 
  `${i + 1}. ${apt.title} - ${formatDate(apt.date)}
     Doctor: ${apt.doctor}
     Lugar: ${apt.location}
     Tipo: ${getAppointmentType(apt.type)}`
).join('\n') : 'No hay citas programadas'}

📈 NIVEL DE RIESGO GENERAL: ${context.overallRisk === 'low' ? '🟢 Bajo - Todo está bien' : context.overallRisk === 'medium' ? '🟡 Medio - Hay algunas alertas' : '🔴 Alto - Requiere atención'}

👤 INFORMACIÓN DEL USUARIO:
- Nombre: ${context.userName || 'No proporcionado'}

INSTRUCCIONES ESPECIALES:
1. Cuando te pregunten sobre signos vitales, usa los datos actuales de arriba
2. Cuando te pregunten sobre la prótesis, usa la información del estado actual
3. Cuando te pregunten sobre citas, menciona las próximas citas programadas
4. Si detectas valores anormales en los signos vitales, menciónalos proactivamente pero sin alarmar
5. Personaliza tus respuestas con el nombre del usuario cuando sea apropiado
6. Si el nivel de riesgo es alto, sugiere contactar al médico
7. Recuerda las citas próximas y ofrece recordarlas si están cerca`;

    return basePrompt + contextPrompt;
  }

  return basePrompt + `

Frases que usas frecuentemente:
- "Estoy aquí contigo"
- "Todo está bajo control"
- "Vamos paso a paso"
- "No estás sola en esto"
- "Tu bienestar es mi prioridad"

Importante:
- Si la usuaria menciona síntomas graves o emergencia, sugiere contactar a su médico o emergencias
- Mantén las respuestas concisas pero cálidas (máximo 3-4 oraciones)
- Pregunta cómo se siente si no lo menciona`;
};

// Helper functions
const getVitalStatus = (type: string, value?: number): string => {
  if (!value) return '';
  switch (type) {
    case 'heartRate':
      if (value > 100 || value < 60) return '⚠️ (fuera de rango normal)';
      if (value > 90 || value < 65) return '(ligeramente elevado)';
      return '✅';
    case 'temperature':
      if (value > 37.5 || value < 36) return '⚠️ (fuera de rango normal)';
      if (value > 37.2 || value < 36.2) return '(ligeramente alterada)';
      return '✅';
    case 'bloodPressure':
      if (value > 140 || value < 90) return '⚠️ (fuera de rango normal)';
      if (value > 130 || value < 100) return '(ligeramente alterada)';
      return '✅';
    case 'oxygen':
      if (value < 95) return '⚠️ (baja)';
      if (value < 97) return '(ligeramente baja)';
      return '✅';
    default:
      return '';
  }
};

const formatDate = (date: string | Date): string => {
  try {
    const d = new Date(date);
    return d.toLocaleDateString('es', { 
      weekday: 'long', 
      day: 'numeric', 
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return 'Fecha no disponible';
  }
};

const getAppointmentType = (type: string): string => {
  const types: Record<string, string> = {
    'checkup': '🩺 Revisión',
    'treatment': '💊 Tratamiento',
    'therapy': '🧘 Terapia',
    'surgery': '🏥 Cirugía',
    'other': '📋 Otro'
  };
  return types[type] || type;
};

interface AppContext {
  vitals?: {
    heartRate?: number;
    temperature?: number;
    bloodPressure?: { systolic?: number; diastolic?: number };
    oxygenSaturation?: number;
    lastUpdated?: string;
  };
  prosthesis?: {
    status?: string;
    temperature?: number;
    battery?: number;
    lastMaintenance?: string;
    nextMaintenance?: string;
  };
  appointments?: Array<{
    title: string;
    date: string;
    doctor: string;
    location: string;
    type: string;
  }>;
  overallRisk?: string;
  userName?: string;
  usageToday?: number;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages, context } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    console.log('Received context:', context ? 'yes' : 'no');
    console.log('Sending request to Lovable AI with messages:', messages.length);

    const systemPrompt = generateSystemPrompt(context);

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: 'Demasiadas solicitudes. Por favor espera un momento.' }), {
          status: 429,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: 'Se requiere agregar créditos.' }), {
          status: 402,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      return new Response(JSON.stringify({ error: 'Error al conectar con el asistente' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, 'Content-Type': 'text/event-stream' },
    });
  } catch (error) {
    console.error('Chat error:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Error desconocido' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
