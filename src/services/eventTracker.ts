// Event Tracker Service - Sends events to external endpoint

const ENDPOINT_URL = 'https://claribel-roseolar-antonetta.ngrok-free.dev/store';

export type EventType = 
  | 'page_view'
  | 'message_sent'
  | 'message_received'
  | 'prosthesis_connected'
  | 'prosthesis_disconnected'
  | 'biometric_data'
  | 'voice_command'
  | 'emergency_button'
  | 'button_click'
  | 'user_action';

export interface EventPayload {
  user_id: string;
  type: string;
  payload: {
    origen: string;
    estado: string;
    event?: EventType;
    timestamp?: number;
    data?: Record<string, unknown>;
    page?: string;
  };
}

export const trackEvent = async (
  event: EventType,
  data?: Record<string, unknown>
): Promise<void> => {
  try {
    const payload: EventPayload = {
      user_id: 'lovable',
      type: 'evento',
      payload: {
        origen: 'lovable',
        estado: 'ok',
        event,
        timestamp: Date.now(),
        data,
        page: window.location.pathname,
      },
    };

    await fetch(ENDPOINT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    // Silent fail - don't interrupt user experience
    console.debug('Event tracking failed:', error);
  }
};

// Convenience functions
export const trackPageView = (pageName: string) => 
  trackEvent('page_view', { page: pageName });

export const trackMessage = (role: 'user' | 'assistant', messageLength: number) =>
  trackEvent(role === 'user' ? 'message_sent' : 'message_received', { role, messageLength });

export const trackProsthesisConnection = (connected: boolean, deviceName?: string) =>
  trackEvent(connected ? 'prosthesis_connected' : 'prosthesis_disconnected', { deviceName });

export const trackBiometricData = (temperatura: number, humedad: number, presion: number) =>
  trackEvent('biometric_data', { temperatura, humedad, presion });

export const trackVoiceCommand = (transcript: string) =>
  trackEvent('voice_command', { transcript });

export const trackEmergency = () =>
  trackEvent('emergency_button', { triggered: true });

export const trackButtonClick = (buttonName: string) =>
  trackEvent('button_click', { button: buttonName });
