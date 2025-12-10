import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface TrendChartProps {
  data: any[];
  dataKey: string;
  color: string;
  title: string;
  domain?: [number, number];
}

const TrendChart: React.FC<TrendChartProps> = ({ data, dataKey, color, title, domain }) => {
  return (
    <div className="bg-medical-panel p-4 rounded-xl border border-gray-800 shadow-lg">
      <h3 className="text-gray-400 text-xs font-bold uppercase mb-4">{title}</h3>
      <div className="h-[120px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis 
              dataKey="timestamp" 
              hide={true} 
            />
            <YAxis 
              domain={domain || ['auto', 'auto']} 
              stroke="#64748b" 
              fontSize={10} 
              tickCount={5}
              width={30}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
              itemStyle={{ color: '#e2e8f0', fontSize: '12px' }}
              labelStyle={{ display: 'none' }}
              formatter={(value: number) => [value.toFixed(1), title]}
            />
            <Line 
              type="monotone" 
              dataKey={dataKey} 
              stroke={color} 
              strokeWidth={2} 
              dot={false} 
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TrendChart;