import React from 'react';
import { cn } from '@/lib/utils';
import { FileText, Download, Share2, Shield, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VitalSigns, VitalHistory } from '@/types/bmon';
import { useToast } from '@/hooks/use-toast';

interface ReportExportProps {
  vitals: VitalSigns;
  history: VitalHistory[];
  userName?: string;
}

export const ReportExport: React.FC<ReportExportProps> = ({
  vitals,
  history,
  userName = 'Paciente',
}) => {
  const { toast } = useToast();

  const generateReport = () => {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const report = `
╔══════════════════════════════════════════════════════════════╗
║                    REPORTE DE SALUD B-MON                    ║
╠══════════════════════════════════════════════════════════════╣
║ Paciente: ${userName.padEnd(48)}║
║ Fecha: ${now.toLocaleDateString('es').padEnd(51)}║
║ Período: ${weekAgo.toLocaleDateString('es')} - ${now.toLocaleDateString('es').padEnd(35)}║
╠══════════════════════════════════════════════════════════════╣
║                    SIGNOS VITALES ACTUALES                   ║
╠══════════════════════════════════════════════════════════════╣
║ Temperatura:        ${vitals.temperature.toFixed(1)}°C ${vitals.temperature > 37.5 ? '⚠️' : '✓'.padEnd(35)}║
║ Ritmo Cardíaco:     ${vitals.heartRate} bpm ${vitals.heartRate > 100 ? '⚠️' : '✓'.padEnd(34)}║
║ Presión Arterial:   ${vitals.bloodPressure.systolic}/${vitals.bloodPressure.diastolic} mmHg ${vitals.bloodPressure.systolic > 140 ? '⚠️' : '✓'.padEnd(29)}║
║ Oxigenación:        ${vitals.oxygenSaturation}% ${vitals.oxygenSaturation < 95 ? '⚠️' : '✓'.padEnd(38)}║
╠══════════════════════════════════════════════════════════════╣
║                    HISTORIAL SEMANAL                         ║
╠══════════════════════════════════════════════════════════════╣
${history.map(h => `║ ${h.date.toLocaleDateString('es').padEnd(12)} | Temp: ${h.temperature.toFixed(1)}° | HR: ${h.heartRate.toString().padEnd(3)} | BP: ${h.bloodPressureSystolic}/${h.bloodPressureDiastolic} | O2: ${h.oxygenSaturation}% ║`).join('\n')}
╠══════════════════════════════════════════════════════════════╣
║                    ESTADO DE PRÓTESIS                        ║
╠══════════════════════════════════════════════════════════════╣
║ Estado: Óptimo                                               ║
║ Batería: 85%                                                 ║
║ Próximo mantenimiento: 60 días                               ║
╠══════════════════════════════════════════════════════════════╣
║ AVISO: Este reporte no sustituye el diagnóstico médico.      ║
║ Consulte siempre a su profesional de salud.                  ║
╚══════════════════════════════════════════════════════════════╝
    `.trim();

    return report;
  };

  const handleExport = () => {
    const report = generateReport();
    const blob = new Blob([report], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bmon-reporte-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: 'Reporte exportado',
      description: 'El archivo se ha descargado correctamente.',
    });
  };

  const handleShare = async () => {
    const report = generateReport();
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Reporte B-MON',
          text: report,
        });
      } catch (err) {
        // User cancelled
      }
    } else {
      // Fallback: copy to clipboard
      await navigator.clipboard.writeText(report);
      toast({
        title: 'Copiado al portapapeles',
        description: 'El reporte se ha copiado. Puedes pegarlo donde quieras.',
      });
    }
  };

  return (
    <div className="glass-card rounded-2xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Reportes
        </h3>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Genera un reporte de tu estado de salud para compartir con tu médico.
      </p>

      <div className="flex gap-3 mb-4">
        <Button
          onClick={handleExport}
          className="flex-1 gradient-primary"
        >
          <Download className="w-4 h-4 mr-2" />
          Descargar
        </Button>
        <Button
          onClick={handleShare}
          variant="outline"
          className="flex-1"
        >
          <Share2 className="w-4 h-4 mr-2" />
          Compartir
        </Button>
      </div>

      {/* Privacy notice */}
      <div className="p-3 rounded-xl bg-muted/50 flex items-start gap-2">
        <Shield className="w-4 h-4 text-muted-foreground mt-0.5" />
        <div>
          <p className="text-xs font-medium">Privacidad de datos</p>
          <p className="text-xs text-muted-foreground">
            Tus datos están protegidos y solo tú controlas con quién los compartes.
          </p>
        </div>
      </div>

      {/* Medical disclaimer */}
      <div className="mt-3 p-3 rounded-xl bg-warning/10 border border-warning/20 flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-warning mt-0.5" />
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-warning">Aviso importante:</span> Este reporte no sustituye el diagnóstico médico profesional. Consulta siempre a tu médico.
        </p>
      </div>
    </div>
  );
};
