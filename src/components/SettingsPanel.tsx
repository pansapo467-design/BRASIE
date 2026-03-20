import React, { useState, useEffect } from 'react';
import { BMonSettings } from '@/types/bmon';
import { cn } from '@/lib/utils';
import { 
  X, 
  Sun, 
  Moon, 
  Monitor, 
  Volume2, 
  Bell, 
  Users, 
  ShieldAlert,
  Gauge,
  User,
  Play
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';

interface SettingsPanelProps {
  settings: BMonSettings;
  onSettingsChange: (settings: BMonSettings) => void;
  onClose: () => void;
  isOpen: boolean;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  onSettingsChange,
  onClose,
  isOpen,
}) => {
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [testingVoice, setTestingVoice] = useState(false);

  // Load available voices
  useEffect(() => {
    if (!isOpen) return;
    
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      const spanishVoices = voices.filter(v => v.lang.includes('es'));
      setAvailableVoices(spanishVoices.length > 0 ? spanishVoices : voices.slice(0, 10));
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;

    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [isOpen]);

  // Test current voice settings
  const testVoice = () => {
    if (testingVoice) return;
    setTestingVoice(true);
    
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance('Hola, soy B-MON, tu asistente de salud personal.');
    utterance.lang = 'es-MX';
    utterance.rate = settings.voiceSpeed;
    
    // Apply voice settings based on tone
    switch (settings.voiceTone) {
      case 'soft':
        utterance.pitch = 0.9;
        utterance.rate = settings.voiceSpeed * 0.9;
        break;
      case 'warm':
        utterance.pitch = 1.0;
        break;
      case 'energetic':
        utterance.pitch = 1.15;
        utterance.rate = settings.voiceSpeed * 1.1;
        break;
    }

    // Find best voice based on gender
    const voices = window.speechSynthesis.getVoices();
    const genderKeywords = settings.voiceGender === 'female' 
      ? ['female', 'paulina', 'monica', 'elena', 'francisca', 'laura', 'maria', 'woman', 'mujer']
      : ['male', 'jorge', 'carlos', 'diego', 'miguel', 'juan', 'man', 'hombre'];
    
    let selectedVoice = voices.find(v => 
      v.lang.includes('es') && genderKeywords.some(k => v.name.toLowerCase().includes(k))
    );
    
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.includes('es-MX')) 
        || voices.find(v => v.lang.includes('es-ES'))
        || voices.find(v => v.lang.includes('es'));
    }
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onend = () => setTestingVoice(false);
    utterance.onerror = () => setTestingVoice(false);
    
    window.speechSynthesis.speak(utterance);
  };

  const handleThemeChange = (theme: BMonSettings['theme']) => {
    onSettingsChange({ ...settings, theme });
    
    // Apply theme
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      // System preference
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  const handleVoiceToneChange = (tone: BMonSettings['voiceTone']) => {
    onSettingsChange({ ...settings, voiceTone: tone });
  };

  const handleVoiceGenderChange = (gender: BMonSettings['voiceGender']) => {
    onSettingsChange({ ...settings, voiceGender: gender });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-foreground/20 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Panel */}
      <div className="relative w-full max-w-md max-h-[85vh] overflow-y-auto bg-card rounded-t-3xl sm:rounded-3xl shadow-2xl animate-slide-in-right">
        <div className="sticky top-0 bg-card z-10 p-5 border-b border-border">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold">Configuración</h2>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {/* Theme Section */}
          <section>
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Sun className="w-4 h-4" />
              Apariencia
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'light' as const, icon: Sun, label: 'Claro' },
                { value: 'dark' as const, icon: Moon, label: 'Oscuro' },
                { value: 'system' as const, icon: Monitor, label: 'Sistema' },
              ].map(({ value, icon: Icon, label }) => (
                <button
                  key={value}
                  onClick={() => handleThemeChange(value)}
                  className={cn(
                    "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                    settings.theme === value 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <Icon className={cn(
                    "w-5 h-5",
                    settings.theme === value ? "text-primary" : "text-muted-foreground"
                  )} />
                  <span className={cn(
                    "text-sm font-medium",
                    settings.theme === value ? "text-primary" : "text-muted-foreground"
                  )}>
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Voice Tone Section */}
          <section>
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Volume2 className="w-4 h-4" />
              Tono de Voz
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'soft' as const, label: 'Suave', desc: 'Calmado' },
                { value: 'warm' as const, label: 'Cálido', desc: 'Natural' },
                { value: 'energetic' as const, label: 'Activo', desc: 'Animado' },
              ].map(({ value, label, desc }) => (
                <button
                  key={value}
                  onClick={() => handleVoiceToneChange(value)}
                  className={cn(
                    "flex flex-col items-center gap-1 p-4 rounded-xl border-2 transition-all",
                    settings.voiceTone === value 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <span className={cn(
                    "text-sm font-medium",
                    settings.voiceTone === value ? "text-primary" : "text-muted-foreground"
                  )}>
                    {label}
                  </span>
                  <span className="text-xs text-muted-foreground">{desc}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Voice Gender Section - NEW */}
          <section>
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <User className="w-4 h-4" />
              Género de Voz
            </h3>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {[
                { value: 'female' as const, label: 'Femenina', emoji: '👩' },
                { value: 'male' as const, label: 'Masculina', emoji: '👨' },
              ].map(({ value, label, emoji }) => (
                <button
                  key={value}
                  onClick={() => handleVoiceGenderChange(value)}
                  className={cn(
                    "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all",
                    settings.voiceGender === value 
                      ? "border-primary bg-primary/10" 
                      : "border-border hover:border-primary/50"
                  )}
                >
                  <span className="text-xl">{emoji}</span>
                  <span className={cn(
                    "text-sm font-medium",
                    settings.voiceGender === value ? "text-primary" : "text-muted-foreground"
                  )}>
                    {label}
                  </span>
                </button>
              ))}
            </div>
            
            {/* Test Voice Button */}
            <Button
              onClick={testVoice}
              disabled={testingVoice}
              variant="outline"
              className="w-full"
            >
              <Play className="w-4 h-4 mr-2" />
              {testingVoice ? 'Reproduciendo...' : 'Probar voz'}
            </Button>
            
            {availableVoices.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2 text-center">
                {availableVoices.length} voces disponibles en tu dispositivo
              </p>
            )}
          </section>

          {/* Voice Speed */}
          <section>
            <h3 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Gauge className="w-4 h-4" />
              Velocidad de Voz
            </h3>
            <div className="px-2">
              <Slider
                value={[settings.voiceSpeed]}
                onValueChange={([value]) => onSettingsChange({ ...settings, voiceSpeed: value })}
                min={0.5}
                max={1.5}
                step={0.1}
                className="w-full"
              />
              <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                <span>Lento</span>
                <span>{settings.voiceSpeed.toFixed(1)}x</span>
                <span>Rápido</span>
              </div>
            </div>
          </section>

          {/* Toggles */}
          <section className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Notificaciones</p>
                  <p className="text-xs text-muted-foreground">Recordatorios y alertas</p>
                </div>
              </div>
              <Switch
                checked={settings.notifications}
                onCheckedChange={(checked) => 
                  onSettingsChange({ ...settings, notifications: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Alertas de Emergencia</p>
                  <p className="text-xs text-muted-foreground">Notificar a contactos</p>
                </div>
              </div>
              <Switch
                checked={settings.emergencyAlerts}
                onCheckedChange={(checked) => 
                  onSettingsChange({ ...settings, emergencyAlerts: checked })
                }
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-muted/50">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Compartir con Familia</p>
                  <p className="text-xs text-muted-foreground">Permitir monitoreo remoto</p>
                </div>
              </div>
              <Switch
                checked={settings.familySharing}
                onCheckedChange={(checked) => 
                  onSettingsChange({ ...settings, familySharing: checked })
                }
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
