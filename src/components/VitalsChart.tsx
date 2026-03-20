import React from 'react';
import { VitalHistory } from '@/types/bmon';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';

interface VitalsChartProps {
  history: VitalHistory[];
  metric: 'heartRate' | 'temperature' | 'bloodPressure' | 'oxygenSaturation';
}

export const VitalsChart: React.FC<VitalsChartProps> = ({ history, metric }) => {
  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('es', { weekday: 'short' }).format(date);
  };

  const data = history.map((h) => ({
    date: formatDate(h.date),
    value: metric === 'bloodPressure' 
      ? h.bloodPressureSystolic 
      : metric === 'heartRate' 
        ? h.heartRate 
        : metric === 'temperature' 
          ? h.temperature 
          : h.oxygenSaturation,
    ...(metric === 'bloodPressure' && { diastolic: h.bloodPressureDiastolic }),
  }));

  const getColor = () => {
    switch (metric) {
      case 'heartRate': return 'hsl(350, 65%, 65%)';
      case 'temperature': return 'hsl(25, 80%, 60%)';
      case 'bloodPressure': return 'hsl(280, 40%, 65%)';
      case 'oxygenSaturation': return 'hsl(180, 50%, 55%)';
    }
  };

  const getUnit = () => {
    switch (metric) {
      case 'heartRate': return 'bpm';
      case 'temperature': return '°C';
      case 'bloodPressure': return 'mmHg';
      case 'oxygenSaturation': return '%';
    }
  };

  return (
    <div className="glass-card rounded-2xl p-4 h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
          <XAxis 
            dataKey="date" 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis 
            stroke="hsl(var(--muted-foreground))"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            domain={['dataMin - 5', 'dataMax + 5']}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '12px',
              fontSize: '12px',
            }}
            formatter={(value: number) => [`${value} ${getUnit()}`, '']}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={getColor()}
            strokeWidth={2}
            dot={{ fill: getColor(), strokeWidth: 0, r: 4 }}
            activeDot={{ r: 6, fill: getColor() }}
          />
          {metric === 'bloodPressure' && (
            <Line
              type="monotone"
              dataKey="diastolic"
              stroke="hsl(280, 40%, 45%)"
              strokeWidth={2}
              dot={{ fill: 'hsl(280, 40%, 45%)', strokeWidth: 0, r: 4 }}
              strokeDasharray="5 5"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
