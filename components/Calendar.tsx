'use client';
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

interface DayInfo {
  dateString: string;
  day: number;
  month: number;
  year: number;
}

interface CalendarProps {
  current?: string;
  onDayPress?: (day: DayInfo) => void;
  markedDates?: Record<string, { selected?: boolean; selectedColor?: string; marked?: boolean; dots?: { color: string }[] }>;
  dayComponent?: (props: { date: DayInfo; state: 'disabled' | 'today' | '' }) => React.ReactNode;
  className?: string;
}

export default function Calendar({ current, onDayPress, markedDates = {}, dayComponent, className = '' }: CalendarProps) {
  const today = new Date();
  const init = current ? new Date(current + 'T00:00:00') : today;
  const [year, setYear] = useState(init.getFullYear());
  const [month, setMonth] = useState(init.getMonth());

  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells: { dateString: string; day: number; month: number; year: number; state: 'disabled' | 'today' | '' }[] = [];

  for (let i = firstDay - 1; i >= 0; i--) {
    const d = daysInPrevMonth - i;
    const m = month === 0 ? 12 : month;
    const y = month === 0 ? year - 1 : year;
    const ds = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    cells.push({ dateString: ds, day: d, month: m, year: y, state: 'disabled' });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    cells.push({ dateString: ds, day: d, month: month+1, year, state: ds === todayStr ? 'today' : '' });
  }

  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) {
    const m = month === 11 ? 1 : month + 2;
    const y = month === 11 ? year + 1 : year;
    const ds = `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    cells.push({ dateString: ds, day: d, month: m, year: y, state: 'disabled' });
  }

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  return (
    <div className={`bg-white rounded-2xl border border-[#EAEAEA] p-4 select-none ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <button onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronLeft size={20} color="#111111" />
        </button>
        <span className="font-bold text-[#111111] text-base">{MONTHS[month]} {year}</span>
        <button onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronRight size={20} color="#111111" />
        </button>
      </div>

      <div className="grid grid-cols-7 mb-2">
        {DAY_NAMES.map(d => (
          <div key={d} className="text-center text-xs font-semibold text-[#A0A0A0] py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell, i) => {
          const mark = markedDates[cell.dateString];
          if (dayComponent) {
            return (
              <div key={i} className="flex justify-center items-center py-0.5">
                {dayComponent({ date: cell, state: cell.state })}
              </div>
            );
          }
          const isSelected = mark?.selected;
          const selColor = mark?.selectedColor || '#111111';
          return (
            <div
              key={i}
              onClick={() => cell.state !== 'disabled' && onDayPress?.(cell)}
              className={`flex flex-col items-center justify-center h-10 rounded-xl cursor-pointer transition-colors mx-0.5 my-0.5
                ${cell.state === 'disabled' ? 'opacity-30 cursor-default' : 'hover:bg-gray-50'}
                ${cell.state === 'today' && !isSelected ? 'font-bold' : ''}
              `}
              style={isSelected ? { backgroundColor: selColor } : {}}
            >
              <span
                className={`text-sm font-medium ${cell.state === 'disabled' ? 'text-[#D3D3D3]' : 'text-[#111111]'}`}
                style={isSelected ? { color: '#FFFFFF' } : {}}
              >
                {cell.day}
              </span>
              {mark?.marked && !isSelected && (
                <div className="w-1 h-1 rounded-full bg-[#111111] mt-0.5" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
