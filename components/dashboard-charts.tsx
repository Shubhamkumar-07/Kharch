'use client';

import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { categories, daysInMonth, money, type Expense } from '@/lib/model';

export type Slice = { name: string; value: number; color: string };
const categoryColors = ['#0E7A5F', '#CC704D', '#6C8A9C', '#D1A451', '#8A6574', '#4D5773', '#BA6168', '#9A9A7A'];

export function DailyChart({ expenses, month, today }: { expenses: Expense[]; month: string; today: string }) {
  const dates = Array.from({ length: daysInMonth(month) }, (_, index) => ({ day: index + 1, value: 0 }));
  for (const { expense_date, amount } of expenses) dates[Number(expense_date.slice(8)) - 1].value += Math.round(amount * 100);
  const rows = dates.map(({ day, value }) => ({ day, value: value / 100 }));
  const focused = today.startsWith(month) ? Number(today.slice(8)) : 0;
  const ticks = [1, 5, 10, 15, 20, 25, rows.length].filter((day) => day <= rows.length);
  const max = Math.max(100, ...rows.map((row) => row.value));
  const step = max <= 100 ? 25 : max <= 1000 ? 250 : 500 * Math.ceil(max / 2000);
  const top = step * Math.ceil(max / step);
  const axis = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  return <div className="daily-chart" aria-label="Bar chart of daily expenses">
    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
      <BarChart data={rows} margin={{ top: 8, right: 5, bottom: 0, left: 0 }} barCategoryGap="23%">
        <CartesianGrid vertical={false} stroke="#ece8df" strokeDasharray="4 4" />
        <XAxis dataKey="day" ticks={ticks} tickLine={false} axisLine={false} tickMargin={10} tick={{ fill: '#736f64', fontSize: 11 }} />
        <YAxis width={50} domain={[0, top]} ticks={axis} tickLine={false} axisLine={false} tick={{ fill: '#736f64', fontSize: 11 }} tickFormatter={(value) => value >= 1000 ? '₹' + (value / 1000) + 'k' : money(value)} />
        <Tooltip cursor={{ fill: '#f5f3ee' }} contentStyle={{ border: '1px solid #e6e2d8', borderRadius: 10 }} labelFormatter={(day) => 'Day ' + day} formatter={(value) => [money(Number(value), true), 'Spent']} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={18} isAnimationActive={false}>
          {rows.map(({ day }) => <Cell key={day} fill={day === focused ? '#0E7A5F' : '#94B7A7'} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  </div>;
}

export function SpendDonut({ expenses, byBank, total }: { expenses: Expense[]; byBank: Slice[]; total: number }) {
  const [view, setView] = useState<'banks' | 'categories'>('banks');
  const grouped = categories.map((name, index) => ({
    name, color: categoryColors[index],
    value: expenses.filter((entry) => entry.category === name).reduce((sum, expense) => sum + Math.round(expense.amount * 100), 0) / 100,
  }));
  const slices = (view === 'banks' ? byBank : grouped).filter(({ value }) => value > 0).sort((a, b) => b.value - a.value);
  return <section className="surface chart-card donut-card" aria-labelledby="donut-title">
    <div className="chart-head"><div><h3 id="donut-title">Spending mix</h3><p>Where it all went</p></div>
      <div className="segmented"><button aria-pressed={view === 'banks'} onClick={() => setView('banks')}>Banks</button><button aria-pressed={view === 'categories'} onClick={() => setView('categories')}>Categories</button></div>
    </div>
    <div className="donut-body">
      <div className="donut-plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
          <PieChart>
            <Pie data={slices.length ? slices : [{ name: 'No spending', value: 1, color: '#edeae3' }]} dataKey="value" nameKey="name" innerRadius="71%" outerRadius="98%" paddingAngle={slices.length > 1 ? 3 : 0} cornerRadius={3} stroke="none" startAngle={90} endAngle={-270} isAnimationActive={false}>
              {(slices.length ? slices : [{ name: '', color: '#edeae3' }]).map((slice) => <Cell key={slice.name} fill={slice.color} />)}
            </Pie>
            {slices.length > 0 && <Tooltip formatter={(value) => money(Number(value), true)} contentStyle={{ border: '1px solid #e6e2d8', borderRadius: 10 }} />}
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-value"><strong>{money(total)}</strong><span>Total spent</span></div>
      </div>
      {slices.length ? <ul className="donut-legend">{slices.map((slice) => <li key={slice.name} title={slice.name + ' · ' + money(slice.value, true)}><span className="bank-dot" style={{ background: slice.color }} /><span>{slice.name}</span><strong>{Math.round(slice.value / total * 100)}%</strong></li>)}</ul> : <p className="muted">Your spending mix will show up here.</p>}
    </div>
  </section>;
}
