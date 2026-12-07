'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export function DashboardChart({ values }: { values: { name: string; count: number }[] }) {
  if (!values.some((value) => value.count > 0)) {
    return <p className="adm-muted adm-small">O gráfico será exibido quando houver propostas.</p>;
  }

  return (
    <>
      <div className="adm-chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={values} margin={{ top: 8, right: 6, bottom: 5, left: -24 }}>
            <CartesianGrid vertical={false} stroke="#34393d" strokeDasharray="4 4" />
            <XAxis dataKey="name" tick={{ fill: '#aeb4b9', fontSize: 11 }} tickLine={false} axisLine={false} />
            <YAxis allowDecimals={false} tick={{ fill: '#aeb4b9', fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: '#282d31' }}
              contentStyle={{ backgroundColor: '#181b1e', borderColor: '#303439', borderRadius: '8px' }}
              labelStyle={{ color: '#f4f5f1' }}
            />
            <Bar dataKey="count" name="Propostas" fill="#c8f351" radius={[5, 5, 0, 0]} maxBarSize={48} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ul className="adm-summary-values" aria-label="Dados do gráfico">
        {values.map(({ name, count }) => <li key={name}><span>{name}</span><strong>{count}</strong></li>)}
      </ul>
    </>
  );
}
