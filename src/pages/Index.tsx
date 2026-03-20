import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { BMonState, BMonSettings, ProsthesisStatus, MedicalAppointment, BMonContext } from '@/types/bmon';
import { useVoiceAssistant } from '@/hooks/useVoiceAssistant';
import { useVitalsSimulation } from '@/hooks/useVitalsSimulation';
import { usePrediction } from '@/hooks/usePrediction';
import { BMonAvatarAnimated } from '@/components/BMonAvatarAnimated';
import { VitalCard } from '@/components/VitalCard';
import { VoiceButton } from '@/components/VoiceButton';
import { EmergencyButton } from '@/components/EmergencyButton';
import { ProsthesisCard } from '@/components/ProsthesisCard';
import { ProsthesisVisual } from '@/components/ProsthesisVisual';
import { SettingsPanel } from '@/components/SettingsPanel';
import { VitalsChart } from '@/components/VitalsChart';
import { AppointmentCard } from '@/components/AppointmentCard';
import { TranscriptDisplay } from '@/components/TranscriptDisplay';
import { RiskIndicator } from '@/components/RiskIndicator';
import { VitalInterpretation } from '@/components/VitalInterpretation';
import { ReportExport } from '@/components/ReportExport';
import { AccessibilityMode } from '@/components/AccessibilityMode';
import { AlertSystem } from '@/components/AlertSystem';
import { ProsthesisConnection } from '@/components/ProsthesisConnection';
import { trackPageView, trackButtonClick } from '@/services/eventTracker';
// NUEVOS IMPORTS PARA LAS PESTAÑAS Y AGENDA
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Heart, 
  Thermometer, 
  Activity, 
  Droplets,
  Settings,
  Calendar as CalendarIcon,
  TrendingUp,
  ChevronRight,
  MessageCircle,
  Users,
  Accessibility,
  Eye,
  ShieldAlert,
  FileText,
  Cpu,
  PlusCircle,
  Save,
  BookOpenText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
// IMPORTS DE FECHAS
import { format, startOfYear, addMonths, isSameMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [bmonState, setBmonState] = useState<BMonState>('calm');
  const [isEmergencyActive, setIsEmergencyActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [accessibilityMode, setAccessibilityMode] = useState(false);
  const [settings, setSettings] = useState<BMonSettings>({
    theme: 'light',
    voiceTone: 'warm',
    voiceSpeed: 1,
    voiceGender: 'female',
    notifications: true,
    emergencyAlerts: true,
    familySharing: false,
  });
  const [selectedChart, setSelectedChart] = useState<'heartRate' | 'temperature' | 'bloodPressure' | 'oxygenSaturation'>('heartRate');
  const [hasGreeted, setHasGreeted] = useState(false);

  // NUEVOS ESTADOS PARA LA AGENDA 2026
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date(2026, 0, 1));
  const [newAppointment, setNewAppointment] = useState({
    title: '',
    doctor: '',
    type: 'checkup',
    location: '',
    time: '09:00'
  });

  const { vitals, history, isAlerting, simulateEmergency, normalizeVitals } = useVitalsSimulation();
  const { predictions, overallRisk, comparison } = usePrediction({ vitals, history });

  const prosthesisStatus: ProsthesisStatus = useMemo(() => ({
    battery: 85,
    temperature: 36.8,
    lastMaintenance: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    nextMaintenance: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'optimal',
  }), []);

  const appointments: MedicalAppointment[] = useMemo(() => [
    {
      id: '1',
      title: 'Consulta de seguimiento',
      date: new Date(2026, 2, 15, 10, 0),
      doctor: 'Dra. María García',
      type: 'checkup',
      location: 'Hospital General, Consultorio 205',
    },
    {
      id: '2',
      title: 'Sesión de quimioterapia',
      date: new Date(2026, 2, 22, 11, 30),
      doctor: 'Dr. Carlos Rodríguez',
      type: 'treatment',
      location: 'Centro Oncológico, Sala 3',
    },
  ], []);

  // Lógica de meses para 2026
  const monthsOfYear = useMemo(() => {
    const startDate = startOfYear(new Date(2026, 0, 1));
    return Array.from({ length: 12 }).map((_, i) => addMonths(startDate, i));
  }, []);

  const handleAddAppointment = () => {
    if (!selectedDate || !newAppointment.title) {
      toast({ title: "Error", description: "Por favor selecciona una fecha y un título.", variant: "destructive" });
      return;
    }
    toast({ title: "Cita Agendada", description: `Cita guardada para el ${format(selectedDate, 'PP', {locale: es})}` });
    setNewAppointment({ title: '', doctor: '', type: 'checkup', location: '', time: '09:00' });
  };

  const aiContext: BMonContext = useMemo(() => ({
    vitals: {
      heartRate: vitals.heartRate,
      temperature: vitals.temperature,
      bloodPressure: {
        systolic: vitals.bloodPressure.systolic,
        diastolic: vitals.bloodPressure.diastolic,
      },
      oxygenSaturation: vitals.oxygenSaturation,
      lastUpdated: vitals.lastUpdated.toISOString(),
    },
    prosthesis: {
      status: prosthesisStatus.status,
      temperature: prosthesisStatus.temperature,
      battery: prosthesisStatus.battery,
      lastMaintenance: prosthesisStatus.lastMaintenance.toISOString(),
      nextMaintenance: prosthesisStatus.nextMaintenance.toISOString(),
    },
    appointments: appointments.map(apt => ({
      title: apt.title,
      date: apt.date.toISOString(),
      doctor: apt.doctor,
      location: apt.location,
      type: apt.type,
    })),
    overallRisk,
    userName: user?.email?.split('@')[0] || 'Usuaria',
    usageToday: 6.5,
  }), [vitals, prosthesisStatus, appointments, overallRisk, user]);
  
  const { 
    isListening, 
    isSpeaking,
    isProcessing,
    transcript,
    toggleListening, 
    speak,
    startListening 
  } = useVoiceAssistant({
    settings,
    onStateChange: setBmonState,
    context: aiContext,
  });

  useEffect(() => {
    trackPageView('home');
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
    });
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!hasGreeted) {
      const timer = setTimeout(() => {
        const riskMessage = overallRisk === 'low' 
          ? 'Tus signos vitales de hoy se ven muy bien.' 
          : overallRisk === 'medium'
            ? 'Hay algunas alertas que debemos revisar juntas.'
            : 'Necesito que prestemos atención a algunas alertas importantes.';
        speak(`Hola, soy B-MON, tu asistente de salud personal. Estoy aquí para cuidarte y acompañarte siempre. ${riskMessage} ¿Cómo te sientes?`);
        setHasGreeted(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [hasGreeted, speak, overallRisk]);

  useEffect(() => {
    if (hasGreeted && !isListening && !isSpeaking) {
      const timer = setTimeout(() => {
        startListening();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [hasGreeted, isListening, isSpeaking, startListening]);

  const handleEmergencyActivate = () => {
    setIsEmergencyActive(true);
    setBmonState('emergency');
    simulateEmergency();
    speak('Modo de emergencia activado. Estoy monitoreando tus signos vitales de cerca. Estoy aquí contigo. ¿Necesitas que contacte a alguien?');
  };

  const handleEmergencyDeactivate = () => {
    setIsEmergencyActive(false);
    setBmonState('calm');
    normalizeVitals();
    speak('Modo de emergencia desactivado. Todo está bajo control. Seguiré cuidándote.');
  };

  const getVitalStatus = (type: string, value: number): 'normal' | 'warning' | 'danger' => {
    switch (type) {
      case 'temperature':
        if (value > 37.5 || value < 36) return 'danger';
        if (value > 37.2 || value < 36.2) return 'warning';
        return 'normal';
      case 'heartRate':
        if (value > 100 || value < 60) return 'danger';
        if (value > 90 || value < 65) return 'warning';
        return 'normal';
      case 'systolic':
        if (value > 140 || value < 90) return 'danger';
        if (value > 130 || value < 100) return 'warning';
        return 'normal';
      case 'oxygen':
        if (value < 95) return 'danger';
        if (value < 97) return 'warning';
        return 'normal';
      default:
        return 'normal';
    }
  };

  if (accessibilityMode) {
    return (
      <div className="relative">
        <Button
          onClick={() => setAccessibilityMode(false)}
          className="fixed top-4 right-4 z-50"
          variant="outline"
        >
          <Eye className="w-4 h-4 mr-2" />
          Modo normal
        </Button>
        <AccessibilityMode
          vitals={vitals}
          overallRisk={overallRisk}
          onSpeak={speak}
          onStartVoiceCommand={toggleListening}
          isListening={isListening}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-32">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b border-border/50">
        <div className="container flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center shadow-button">
              <Heart className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg">B-MON</h1>
              <p className="text-xs text-muted-foreground">Tu compañera de salud</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setAccessibilityMode(true)} className="rounded-full" title="Modo accesibilidad">
              <Accessibility className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate('/contacts')} className="rounded-full">
              <Users className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)} className="rounded-full">
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container px-4 py-6">
        <Tabs defaultValue="dashboard" className="w-full">
          <TabsList className="grid grid-cols-5 w-full mb-8 sticky top-20 z-30 bg-background/95 backdrop-blur shadow-sm">
            <TabsTrigger value="dashboard" title="Dashboard"><Heart className="w-4 h-4" /></TabsTrigger>
            <TabsTrigger value="protesis" title="Prótesis"><Cpu className="w-4 h-4" /></TabsTrigger>
            <TabsTrigger value="alertas" title="Alertas"><ShieldAlert className="w-4 h-4" /></TabsTrigger>
            <TabsTrigger value="reportes" title="Reportes"><FileText className="w-4 h-4" /></TabsTrigger>
            <TabsTrigger value="agenda" title="Agenda"><CalendarIcon className="w-4 h-4" /></TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6 animate-fade-in">
            <section className="flex flex-col items-center py-6">
              <BMonAvatarAnimated state={bmonState === 'emergency' ? 'alert' : bmonState === 'alert' ? 'alert' : bmonState as any} size="xl" showLabel />
              <p className={cn("mt-4 text-center text-sm max-w-xs", bmonState === 'emergency' ? "text-destructive font-medium" : "text-muted-foreground")}>
                {bmonState === 'calm' && (overallRisk === 'low' ? "Estoy aquí cuidándote. Todo está bien. 💙" : overallRisk === 'medium' ? "Estoy atenta. Hay algunas cosas que revisar." : "Necesito tu atención. Revisa las alertas.")}
                {bmonState === 'listening' && "Te escucho, cuéntame..."}
                {bmonState === 'speaking' && (isProcessing ? "Pensando..." : "Déjame decirte algo...")}
                {bmonState === 'alert' && "Estoy atenta a tus signos vitales."}
                {bmonState === 'emergency' && "Modo emergencia activo. Estoy contigo."}
              </p>
              <Button onClick={() => navigate('/chat')} className="mt-4 gradient-primary shadow-button rounded-full px-6">
                <MessageCircle className="w-4 h-4 mr-2" />
                Chatear con B-MON
              </Button>
            </section>
            <RiskIndicator overallRisk={overallRisk} predictions={predictions} />
            <div className="flex items-center justify-between mb-4 mt-8">
              <h2 className="font-display font-bold text-lg">Signos Vitales</h2>
              <span className="text-xs text-muted-foreground">{vitals.lastUpdated.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <VitalCard icon={Heart} label="Ritmo Cardíaco" value={vitals.heartRate} unit="bpm" status={getVitalStatus('heartRate', vitals.heartRate)} animateHeartbeat />
              <VitalCard icon={Thermometer} label="Temperatura" value={vitals.temperature.toFixed(1)} unit="°C" status={getVitalStatus('temperature', vitals.temperature)} />
              <VitalCard icon={Activity} label="Presión Arterial" value={`${vitals.bloodPressure.systolic}/${vitals.bloodPressure.diastolic}`} unit="mmHg" status={getVitalStatus('systolic', vitals.bloodPressure.systolic)} />
              <VitalCard icon={Droplets} label="Oxigenación" value={vitals.oxygenSaturation} unit="%" status={getVitalStatus('oxygen', vitals.oxygenSaturation)} />
            </div>
            <VitalInterpretation comparison={comparison} lastUpdate={vitals.lastUpdated} isConnected={true} isSimulated={true} />
            <div className="mt-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-lg flex items-center gap-2"><TrendingUp className="w-5 h-5 text-primary" />Historial</h2>
              </div>
              <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                {[{ key: 'heartRate' as const, label: 'Corazón' }, { key: 'temperature' as const, label: 'Temperatura' }, { key: 'bloodPressure' as const, label: 'Presión' }, { key: 'oxygenSaturation' as const, label: 'Oxígeno' }].map(({ key, label }) => (
                  <button key={key} onClick={() => setSelectedChart(key)} className={cn("px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all", selectedChart === key ? "gradient-primary text-white shadow-button" : "bg-muted text-muted-foreground hover:bg-muted/80")}>{label}</button>
                ))}
              </div>
              <VitalsChart history={history} metric={selectedChart} />
            </div>
          </TabsContent>

          <TabsContent value="protesis" className="space-y-6 animate-fade-in">
            <h2 className="font-display font-bold text-lg">Estado de la Prótesis</h2>
            <ProsthesisConnection />
            <ProsthesisVisual status={prosthesisStatus} usageToday={6.5} usageYesterday={5.2} />
            <ProsthesisCard status={prosthesisStatus} />
          </TabsContent>

          <TabsContent value="alertas" className="space-y-6 animate-fade-in">
            <h2 className="font-display font-bold text-lg">Sistema de Alertas</h2>
            <AlertSystem vitals={vitals} prosthesisTemp={prosthesisStatus.temperature} prosthesisZones={[{ name: 'Superior', temperature: prosthesisStatus.temperature - 0.5, pressure: 'normal' }, { name: 'Central', temperature: prosthesisStatus.temperature, pressure: 'normal' }, { name: 'Inferior', temperature: prosthesisStatus.temperature + 0.3, pressure: 'low' }, { name: 'Lateral Izq.', temperature: prosthesisStatus.temperature - 0.2, pressure: 'normal' }, { name: 'Lateral Der.', temperature: prosthesisStatus.temperature + 0.1, pressure: 'high' }]} usageToday={6.5} onSpeak={speak} onExportReport={() => { const element = document.querySelector('[data-export-report]'); if (element) element.scrollIntoView({ behavior: 'smooth' }); }} isConnected={true} isSimulated={true} />
          </TabsContent>

          <TabsContent value="reportes" className="space-y-6 animate-fade-in">
            <h2 className="font-display font-bold text-lg">Reportes Médicos</h2>
            <ReportExport vitals={vitals} history={history} userName={user?.email?.split('@')[0] || 'Usuario'} />
          </TabsContent>

          {/* ============================================================ */}
          {/* PESTAÑA 5: AGENDA 2026 (REDISEÑO INTEGRADO)                */}
          {/* ============================================================ */}
          <TabsContent value="agenda" className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="md:col-span-2 space-y-6">
                <Card className="border-border/50 bg-card/50 backdrop-blur shadow-lg">
                  <CardHeader className="bg-muted/50 border-b border-border/50">
                    <CardTitle className="text-xl flex items-center gap-2">
                      <PlusCircle className="w-5 h-5 text-primary" />
                      Nueva Cita: {selectedDate ? format(selectedDate, "dd 'de' MMMM", { locale: es }) : "..."}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                      <div className="space-y-2 sm:col-span-2">
                        <Label className="text-sm font-medium text-muted-foreground">Concepto de la Cita</Label>
                        <Input placeholder="ej: Revisión de prótesis" value={newAppointment.title} onChange={(e) => setNewAppointment({...newAppointment, title: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Médico / Especialista</Label>
                        <Input placeholder="ej: Dra. María García" value={newAppointment.doctor} onChange={(e) => setNewAppointment({...newAppointment, doctor: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Hora</Label>
                        <Input type="time" value={newAppointment.time} onChange={(e) => setNewAppointment({...newAppointment, time: e.target.value})} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Tipo</Label>
                        <Select value={newAppointment.type} onValueChange={(v) => setNewAppointment({...newAppointment, type: v})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="checkup">Consulta General</SelectItem>
                            <SelectItem value="treatment">Tratamiento</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Ubicación</Label>
                        <Input placeholder="ej: Hospital Central" value={newAppointment.location} onChange={(e) => setNewAppointment({...newAppointment, location: e.target.value})} />
                      </div>
                      <Button onClick={handleAddAppointment} className="sm:col-span-2 w-full gradient-primary text-white h-12 rounded-xl mt-2">
                        <Save className="w-5 h-5 mr-2" /> Guardar Cita 2026
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-border/50 bg-card/50 backdrop-blur">
                <CardHeader className="bg-muted/50 border-b border-border/50"><CardTitle className="text-lg">Calendario 2026</CardTitle></CardHeader>
                <CardContent className="p-4 flex justify-center">
                  <Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} locale={es} fromDate={new Date(2026, 0, 1)} toDate={new Date(2026, 11, 31)} defaultMonth={new Date(2026, 0)} />
                </CardContent>
              </Card>
            </div>

            <div className="pt-6">
              <h3 className="font-display font-bold text-2xl mb-6 flex items-center gap-2"><BookOpenText className="w-6 h-6 text-primary" />Vista Anual 2026</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {monthsOfYear.map((month) => (
                  <Card key={month.toString()} className={cn("border-border/50", isSameMonth(month, selectedDate || new Date()) ? "border-primary/50 bg-primary/5" : "bg-card/30")}>
                    <CardHeader className="p-3 border-b border-border/50 bg-muted/20">
                      <CardTitle className="text-sm font-bold capitalize text-center">{format(month, 'MMMM', { locale: es })}</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4 h-24 flex items-center justify-center">
                      {appointments.filter(a => isSameMonth(a.date, month)).length > 0 ? (
                        <div className="text-xs font-medium text-primary bg-primary/10 px-2 py-1 rounded-full">
                          {appointments.filter(a => isSameMonth(a.date, month)).length} cita(s)
                        </div>
                      ) : (
                        <span className="text-[10px] text-muted-foreground italic">Sin eventos</span>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      <TranscriptDisplay transcript={transcript} isListening={isListening} />

      <div className="fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-xl border-t border-border/50 py-4 px-6 z-50">
        <div className="container flex items-center justify-center gap-6">
          <VoiceButton isListening={isListening} isSpeaking={isSpeaking} onToggle={toggleListening} />
          <EmergencyButton isActive={isEmergencyActive} onActivate={handleEmergencyActivate} onDeactivate={handleEmergencyDeactivate} />
        </div>
      </div>

      <SettingsPanel isOpen={showSettings} settings={settings} onSettingsChange={setSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
};

export default Index;
