'use client';
import React, { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { useGoals, getKSTDateStr } from '@/context/GoalsContext';
import Calendar from '@/components/Calendar';

export default function WeeklyScreen() {
  const [selDate, setSelDate] = useState(getKSTDateStr());
  const [memoInput, setMemoInput] = useState('');
  const { goals, memos, addMemo, deleteMemo, toggleMemo } = useGoals();

  const currentMemos = memos[selDate] || [];
  const activeGoals = goals.filter(g => (g.scheduleMap?.[selDate] || 0) > 0);

  const addTask = () => {
    if (memoInput.trim()) { addMemo(selDate, memoInput.trim()); setMemoInput(''); }
  };

  return (
    <div className="px-5 pt-12 pb-6">
      <h1 className="text-2xl font-bold text-[#111111] mb-5">Weekly Schedule</h1>

      <Calendar
        current={selDate}
        onDayPress={day => setSelDate(day.dateString)}
        dayComponent={({ date, state }) => {
          const dStr = date.dateString;
          const dMemos = memos[dStr] || [];
          const dGoals = goals.filter(g => (g.scheduleMap?.[dStr] || 0) > 0);

          let dayTotal = 0, dayDone = 0;
          dGoals.forEach(g => {
            dayTotal += g.scheduleMap[dStr];
            dayDone += Math.min(g.currentMap?.[dStr] || 0, g.scheduleMap[dStr]);
          });

          const memoDone = dMemos.filter(m => m.completed).length;
          const totalCount = dayTotal + dMemos.length;
          const doneCount = dayDone + memoDone;
          const rate = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
          const isSelected = dStr === selDate;
          const isFull = rate >= 100 && totalCount > 0;

          return (
            <button
              onClick={() => setSelDate(dStr)}
              className={`w-11 h-[50px] flex flex-col items-center justify-center rounded-xl transition-all
                ${isSelected ? 'border-2 border-[#111111]' : ''}
                ${isFull && !isSelected ? 'bg-[#F0F0F0]' : ''}
                ${state === 'disabled' ? 'opacity-30 cursor-default' : 'hover:bg-gray-50'}
              `}
            >
              <span className={`text-[13px] ${state === 'disabled' ? 'text-[#D3D3D3]' : 'text-[#111111]'} ${isSelected ? 'font-bold' : 'font-normal'}`}>
                {date.day}
              </span>
              {totalCount > 0 && (
                <span className="text-[9px] font-bold text-[#111111]">{rate}%</span>
              )}
              <div className="flex flex-col items-center gap-0.5 mt-0.5">
                {dMemos.length > 0 && <div className="w-1 h-1 rounded-full bg-[#111111]" />}
                {dGoals.slice(0, 3).map(g => (
                  <div key={g.id} className="h-0.5 rounded-full" style={{ backgroundColor: g.color, width: '60%' }} />
                ))}
              </div>
            </button>
          );
        }}
      />

      <div className="mt-5">
        <h2 className="text-lg font-bold text-[#111111] mb-3">Plan for {selDate}</h2>

        {/* Goals for selected date */}
        {activeGoals.map(g => (
          <div key={g.id} className="flex items-center bg-white border border-[#EAEAEA] rounded-xl p-4 mb-2">
            <div className="w-2.5 h-2.5 rounded-full mr-3 flex-shrink-0" style={{ backgroundColor: g.color }} />
            <span className="text-base font-bold text-[#111111] flex-1">{g.name}</span>
            <div className="bg-[#F9F9F9] border border-[#EAEAEA] px-3 py-1.5 rounded-full">
              <span className="text-xs font-bold text-[#111111]">
                {g.currentMap?.[selDate] || 0} / {g.scheduleMap[selDate]}{g.unit}
              </span>
            </div>
          </div>
        ))}

        {activeGoals.length > 0 && <div className="h-px bg-[#EAEAEA] my-4" />}

        {/* Memo Input */}
        <div className="flex gap-2.5 mb-5">
          <input
            className="flex-1 bg-white border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base"
            placeholder="Add a task"
            value={memoInput}
            onChange={e => setMemoInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addTask(); }}
          />
          <button
            onClick={addTask}
            className="w-[52px] h-[52px] bg-[#111111] rounded-xl flex items-center justify-center flex-shrink-0 hover:opacity-80 transition-opacity"
          >
            <Plus size={24} color="white" />
          </button>
        </div>

        {/* Memo List */}
        {currentMemos.map(m => (
          <div
            key={m.id}
            className={`flex items-center justify-between p-4 rounded-xl border mb-2.5 ${m.completed ? 'bg-[#F9F9F9] border-[#EAEAEA]' : 'bg-white border-[#EAEAEA]'}`}
          >
            <button
              onClick={() => toggleMemo(selDate, m.id)}
              className="flex items-center gap-3 flex-1 min-w-0"
            >
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${m.completed ? 'bg-[#111111] border-[#111111]' : 'border-[#D3D3D3]'}`}>
                {m.completed && <Check size={14} color="white" strokeWidth={3} />}
              </div>
              <span className={`text-base flex-1 text-left ${m.completed ? 'text-[#A0A0A0] line-through font-normal' : 'text-[#111111] font-semibold'}`}>
                {m.text}
              </span>
            </button>
            <button onClick={() => deleteMemo(selDate, m.id)} className="ml-3 hover:opacity-60 transition-opacity flex-shrink-0">
              <Trash2 size={18} color="#111111" />
            </button>
          </div>
        ))}

        {currentMemos.length === 0 && activeGoals.length === 0 && (
          <div className="bg-white border border-[#EAEAEA] rounded-2xl p-8 text-center">
            <p className="text-[#A0A0A0] text-sm">No plans for this day.</p>
          </div>
        )}
      </div>
    </div>
  );
}
