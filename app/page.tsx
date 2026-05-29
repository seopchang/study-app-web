'use client';
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalIcon, Plus, Minus, Check, CheckCircle2 } from 'lucide-react';
import { useGoals, getKSTDateStr, DDay } from '@/context/GoalsContext';
import Calendar from '@/components/Calendar';
import Modal from '@/components/Modal';

export default function HomeScreen() {
  const { goals, memos, toggleMemo, updateGoalCurrent, ddays, setDdays } = useGoals();

  const todayKST = getKSTDateStr();
  const [selectedDate, setSelectedDate] = useState(todayKST);
  const [isCalendarVisible, setCalendarVisible] = useState(false);
  const [isDdayModal, setDdayModal] = useState(false);
  const [ddayName, setDdayName] = useState('');
  const [ddayDate, setDdayDate] = useState('');
  const [editingDdayId, setEditingDdayId] = useState<string | null>(null);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  const todaysMemos = memos[selectedDate] || [];
  const completedMemosCount = todaysMemos.filter(m => m.completed).length;
  const activeGoals = goals.filter(g => (g.scheduleMap?.[selectedDate] || 0) > 0);

  let totalRecommend = 0, totalDone = 0;
  activeGoals.forEach(g => {
    totalRecommend += Number(g.scheduleMap[selectedDate] || 0);
    totalDone += Math.min(Number(g.currentMap?.[selectedDate] || 0), Number(g.scheduleMap[selectedDate] || 0));
  });

  const totalTasks = totalRecommend + todaysMemos.length;
  const completedTasks = totalDone + completedMemosCount;
  const rate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const goDate = (offset: number) => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + offset);
    setSelectedDate(getKSTDateStr(d));
  };

  const handleSaveDday = () => {
    if (!ddayName || !ddayDate) return;
    if (editingDdayId) {
      setDdays(ddays.map(d => d.id === editingDdayId ? { ...d, name: ddayName, date: ddayDate } : d));
    } else {
      setDdays([...ddays, { id: Date.now().toString(), name: ddayName, date: ddayDate }]);
    }
    setDdayModal(false); setDdayName(''); setDdayDate(''); setEditingDdayId(null);
  };

  const openEditDday = (d: DDay) => {
    setEditingDdayId(d.id); setDdayName(d.name); setDdayDate(d.date); setDdayModal(true);
  };

  const deleteDday = () => {
    if (editingDdayId) setDdays(ddays.filter(d => d.id !== editingDdayId));
    setDdayModal(false); setDdayName(''); setDdayDate(''); setEditingDdayId(null);
  };

  const getDdayText = (date: string) => {
    const diff = Math.ceil((new Date(date).getTime() - new Date(todayKST + 'T00:00:00').getTime()) / 86400000);
    return diff === 0 ? 'D-Day' : diff > 0 ? `D-${diff}` : `D+${Math.abs(diff)}`;
  };

  return (
    <div className="px-5 pt-12 pb-6">
      {/* D-Day Strip */}
      {selectedDate === todayKST && (
        <div className="flex gap-2 overflow-x-auto pb-2 mb-5 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
          {ddays.map(d => (
            <button
              key={d.id}
              onClick={() => openEditDday(d)}
              className="flex-shrink-0 flex items-center gap-2 bg-white border border-[#EAEAEA] px-4 py-2.5 rounded-xl hover:border-[#111111] transition-colors"
            >
              <span className="text-[13px] text-[#7E7E7E] whitespace-nowrap">{d.name}</span>
              <span className="text-[14px] font-bold text-[#111111] whitespace-nowrap">{getDdayText(d.date)}</span>
            </button>
          ))}
          <button
            onClick={() => { setEditingDdayId(null); setDdayName(''); setDdayDate(''); setDdayModal(true); }}
            className="flex-shrink-0 flex items-center gap-1.5 bg-white border border-[#EAEAEA] px-4 py-2.5 rounded-xl hover:border-[#111111] transition-colors"
          >
            <Plus size={15} color="#7E7E7E" />
            <span className="text-[13px] font-bold text-[#7E7E7E]">Add D-Day</span>
          </button>
        </div>
      )}

      {/* Date Navigation */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => goDate(-1)} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
          <ChevronLeft size={24} color="#111111" />
        </button>
        <button
          onClick={() => setCalendarVisible(true)}
          className="flex items-center gap-2 hover:opacity-70 transition-opacity"
        >
          <span className="text-base font-bold text-[#111111]">{selectedDate}</span>
          <CalIcon size={16} color="#111111" />
        </button>
        <button
          onClick={() => goDate(1)}
          disabled={selectedDate === todayKST}
          className="p-1 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-30"
        >
          <ChevronRight size={24} color="#111111" />
        </button>
      </div>

      <h1 className="text-2xl font-bold text-[#111111] mb-5">
        {selectedDate === todayKST ? "Today's Progress" : 'Daily Progress'}
      </h1>

      {/* Progress Card */}
      <div className="bg-[#111111] rounded-2xl p-6 flex items-center gap-5 mb-6">
        <div className={`w-[70px] h-[70px] rounded-full border-[3px] flex items-center justify-center flex-shrink-0 ${rate >= 100 ? 'border-white' : 'border-[#4A4A4A]'}`}>
          <span className="text-white text-base font-bold">{rate >= 100 ? 'Clear' : `${rate}%`}</span>
        </div>
        <div>
          <p className="text-[#A0A0A0] text-sm mb-1">Completion rate</p>
          <p className="text-white text-xl font-bold">{rate >= 100 ? '100% Clear' : `${rate}% Complete`}</p>
        </div>
      </div>

      {/* Tasks */}
      <h2 className="text-lg font-bold text-[#111111] mb-3 mt-2">Tasks</h2>
      {todaysMemos.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-8 text-center mb-8">
          <p className="text-[#A0A0A0] text-sm">No tasks scheduled.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 mb-8">
          {todaysMemos.map(memo => (
            <button
              key={memo.id}
              onClick={() => toggleMemo(selectedDate, memo.id)}
              className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-colors ${memo.completed ? 'bg-[#F9F9F9] border-[#EAEAEA]' : 'bg-white border-[#EAEAEA] hover:border-gray-300'}`}
            >
              <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${memo.completed ? 'bg-[#111111] border-[#111111]' : 'border-[#D3D3D3]'}`}>
                {memo.completed && <Check size={14} color="white" strokeWidth={3} />}
              </div>
              <span className={`text-base font-semibold flex-1 ${memo.completed ? 'text-[#A0A0A0] line-through font-normal' : 'text-[#111111]'}`}>
                {memo.text}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Goals */}
      <h2 className="text-lg font-bold text-[#111111] mb-3 mt-2">Goals</h2>
      {activeGoals.length === 0 ? (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-8 text-center mb-8">
          <p className="text-[#A0A0A0] text-sm">No goals scheduled.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2.5 mb-8">
          {activeGoals.map(goal => {
            const recommend = Number(goal.scheduleMap[selectedDate] || 0);
            const current = Number(goal.currentMap?.[selectedDate] || 0);
            const isCompleted = current >= recommend && recommend > 0;
            return (
              <div
                key={goal.id}
                className="flex items-center gap-3 bg-white p-4 rounded-xl border transition-all"
                style={{ borderColor: isCompleted ? goal.color : '#EAEAEA', borderWidth: isCompleted ? 2 : 1 }}
              >
                <div className="w-1 rounded-full self-stretch" style={{ backgroundColor: goal.color }} />
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold text-[#111111] truncate">{goal.name}</p>
                  <p className="text-[13px] text-[#7E7E7E]">Amount: {recommend} {goal.unit}</p>
                </div>
                <div className="flex items-center gap-2 bg-[#F4F4F4] rounded-full px-3 py-1.5">
                  <button
                    onClick={() => updateGoalCurrent(goal.id, selectedDate, -1)}
                    className="hover:opacity-60 transition-opacity"
                  >
                    <Minus size={17} color="#111111" />
                  </button>
                  <span className="text-base font-bold text-[#111111] min-w-[20px] text-center">{current}</span>
                  <button
                    onClick={() => {
                      if (current >= recommend) setAlertMsg('오늘 할당량을 모두 달성했습니다!\n목표량을 늘리고 싶다면 목표 관리 탭에서 일정을 수정해주세요.');
                      else updateGoalCurrent(goal.id, selectedDate, 1);
                    }}
                    className="hover:opacity-60 transition-opacity"
                  >
                    <Plus size={17} color="#111111" />
                  </button>
                </div>
                {isCompleted && <CheckCircle2 size={28} style={{ color: goal.color, flexShrink: 0 }} />}
              </div>
            );
          })}
        </div>
      )}

      {/* Alert Modal */}
      <Modal visible={!!alertMsg} onClose={() => setAlertMsg(null)} position="center">
        <h3 className="text-lg font-bold text-[#111111] mb-2">Goal Reached!</h3>
        <p className="text-[#7E7E7E] text-sm mb-5 whitespace-pre-line">{alertMsg}</p>
        <button onClick={() => setAlertMsg(null)} className="w-full bg-[#111111] text-white font-bold py-3.5 rounded-xl">
          확인
        </button>
      </Modal>

      {/* Calendar Modal */}
      <Modal visible={isCalendarVisible} onClose={() => setCalendarVisible(false)} position="center">
        <Calendar
          current={selectedDate}
          onDayPress={day => { setSelectedDate(day.dateString); setCalendarVisible(false); }}
          markedDates={{ [selectedDate]: { selected: true, selectedColor: '#111111' } }}
        />
        <button onClick={() => setCalendarVisible(false)} className="w-full mt-3 py-3.5 text-[#7E7E7E] font-bold">
          Close
        </button>
      </Modal>

      {/* D-Day Modal */}
      <Modal visible={isDdayModal} onClose={() => setDdayModal(false)} position="bottom">
        <h3 className="text-lg font-bold text-[#111111] mb-4">{editingDdayId ? 'Edit D-Day' : 'Add D-Day'}</h3>
        <input
          className="w-full bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base mb-4"
          placeholder="Name"
          value={ddayName}
          onChange={e => setDdayName(e.target.value)}
        />
        <Calendar
          current={ddayDate || todayKST}
          onDayPress={day => setDdayDate(day.dateString)}
          markedDates={{ [ddayDate]: { selected: true, selectedColor: '#111111' } }}
        />
        {ddayDate && (
          <p className="text-center text-sm font-bold text-[#111111] mt-2">Selected: {ddayDate}</p>
        )}
        <div className="flex gap-2.5 mt-4">
          {editingDdayId && (
            <button onClick={deleteDday} className="flex-1 border border-[#111111] text-[#111111] font-bold py-3.5 rounded-xl">
              Delete
            </button>
          )}
          <button onClick={handleSaveDday} className="flex-[2] bg-[#111111] text-white font-bold py-3.5 rounded-xl">
            Save
          </button>
        </div>
        <button onClick={() => setDdayModal(false)} className="w-full mt-2 py-3.5 text-[#7E7E7E] font-bold">
          Cancel
        </button>
      </Modal>
    </div>
  );
}
