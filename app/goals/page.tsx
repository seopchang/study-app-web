'use client';
import React, { useState, useMemo } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import { useGoals, PALETTE, getKSTDateStr, Goal } from '@/context/GoalsContext';
import Calendar from '@/components/Calendar';
import Modal from '@/components/Modal';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function GoalsScreen() {
  const { goals, addGoal, updateGoal, deleteGoal, updateGoalScheduleMap } = useGoals();

  const [modalVisible, setModalVisible] = useState(false);
  const [balanceModal, setBalanceModal] = useState(false);
  const [quotaModal, setQuotaModal] = useState(false);
  const [datePickerModal, setDatePickerModal] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  // Goal form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [total, setTotal] = useState('');
  const [unit, setUnit] = useState('');
  const [end, setEnd] = useState('');
  const [days, setDays] = useState<string[]>([]);
  const [color, setColor] = useState(PALETTE[0]);
  const [style, setStyle] = useState<'even' | 'custom'>('even');
  const [customQuota, setCustomQuota] = useState('');

  // Schedule edit state
  const [localSchedule, setLocalSchedule] = useState<Record<string, number>>({});
  const [pending, setPending] = useState(0);
  const [editDate, setEditDate] = useState('');
  const [editVal, setEditVal] = useState('');
  const [selGoal, setSelGoal] = useState<Goal | null>(null);
  const [balanceKey, setBalanceKey] = useState(0);

  const resetForm = () => {
    setEditingId(null); setName(''); setTotal(''); setUnit('');
    setEnd(''); setDays([]); setColor(PALETTE[0]); setStyle('even'); setCustomQuota('');
  };

  const openEdit = (g: Goal) => {
    setEditingId(g.id); setName(g.name); setTotal(g.total.toString());
    setUnit(g.unit); setEnd(g.endDate); setDays(g.days);
    setColor(g.color); setStyle((g.distributionStyle as 'even' | 'custom') || 'even');
    setCustomQuota(g.customDailyQuota?.toString() || '');
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!name || !total || !end || days.length === 0) {
      setAlertMsg('Please fill all required fields.'); return;
    }
    const totalNum = Number(total);
    const quotaNum = Number(customQuota);

    if (style === 'custom') {
      const todayStr = getKSTDateStr();
      const [ty, tm, td] = todayStr.split('-').map(Number);
      const [ey, em, ed] = end.split('-').map(Number);
      const startDate = new Date(ty, tm - 1, td);
      const endDate = new Date(ey, em - 1, ed);
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      let activeDaysCount = 0;
      const check = new Date(startDate);
      while (check <= endDate) {
        if (days.includes(dayNames[check.getDay()])) activeDaysCount++;
        check.setDate(check.getDate() + 1);
      }
      let remainingAmount = totalNum;
      if (editingId) {
        const cur = goals.find(g => g.id === editingId);
        if (cur) {
          let pastTotal = 0;
          Object.keys(cur.scheduleMap || {}).forEach(dk => {
            if (dk < todayStr) pastTotal += Number(cur.scheduleMap[dk] || 0);
          });
          remainingAmount = Math.max(0, totalNum - pastTotal);
        }
      }
      if (activeDaysCount * quotaNum < remainingAmount) {
        setAlertMsg(`Deadline: ${end}\nAvailable days: ${activeDaysCount} days\nMax capacity: ${activeDaysCount * quotaNum} ${unit}\n\nYou need at least ${remainingAmount} ${unit}. Please increase daily amount or extend the deadline.`);
        return;
      }
    }

    const data = { name, total: totalNum, unit, endDate: end, days, color, distributionStyle: style, customDailyQuota: quotaNum };
    if (editingId) updateGoal(editingId, data);
    else addGoal(data);
    setModalVisible(false); resetForm();
  };

  const openBalance = (g: Goal) => {
    setSelGoal(g);
    setLocalSchedule({ ...g.scheduleMap });
    setPending(0);
    setBalanceKey(k => k + 1);
    setBalanceModal(true);
  };

  const submitQuotaEdit = () => {
    const newVal = parseInt(editVal);
    if (isNaN(newVal) || newVal < 0) { setAlertMsg('Invalid amount.'); return; }
    const diff = (localSchedule[editDate] || 0) - newVal;
    setLocalSchedule(prev => ({ ...prev, [editDate]: newVal }));
    setPending(p => p + diff);
    setQuotaModal(false);
  };

  const markedForUpdate = useMemo(() => {
    const marks: Record<string, { marked: boolean }> = {};
    Object.keys(localSchedule).forEach(d => { marks[d] = { marked: true }; });
    return marks;
  }, [localSchedule]);

  const toggleDay = (day: string) => {
    setDays(prev => prev.includes(day) ? prev.filter(x => x !== day) : [...prev, day]);
  };

  return (
    <div className="px-5 pt-12 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-bold text-[#111111]">Goals</h1>
        <button
          onClick={() => { resetForm(); setModalVisible(true); }}
          className="bg-[#111111] text-white text-[13px] font-bold px-4 py-2.5 rounded-full hover:opacity-80 transition-opacity"
        >
          Add Goal
        </button>
      </div>

      {/* Goals List */}
      {goals.length === 0 && (
        <div className="bg-white border border-[#EAEAEA] rounded-2xl p-10 text-center">
          <p className="text-[#A0A0A0] text-sm">No goals yet. Add your first goal!</p>
        </div>
      )}
      <div className="flex flex-col gap-4">
        {goals.map(g => {
          const rate = g.total > 0 ? Math.min(Math.round((g.current / g.total) * 100), 100) : 0;
          return (
            <button
              key={g.id}
              onClick={() => openBalance(g)}
              className="bg-white border border-[#EAEAEA] rounded-2xl p-5 text-left hover:border-gray-300 transition-colors w-full"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: g.color }} />
                    <span className="text-[17px] font-bold text-[#111111] truncate">{g.name}</span>
                  </div>
                  <p className="text-[13px] text-[#7E7E7E] font-medium mb-3">
                    Progress: {g.current} / {g.total}{g.unit}
                  </p>
                  {/* Progress bar */}
                  <div className="relative h-4 bg-[#EAEAEA] rounded-full overflow-hidden mb-2">
                    <div
                      className="absolute left-0 top-0 h-full rounded-full transition-all"
                      style={{ backgroundColor: g.color, width: `${rate}%` }}
                    />
                    <span
                      className="absolute inset-0 flex items-center justify-center text-[10px] font-bold z-10"
                      style={{ color: rate > 50 ? '#FFFFFF' : '#111111' }}
                    >
                      {rate}%
                    </span>
                  </div>
                  <p className="text-xs text-[#A0A0A0]">{g.days.join(', ')} | Ends: {g.endDate}</p>
                </div>
                <div className="flex gap-3 ml-3 flex-shrink-0">
                  <button
                    onClick={e => { e.stopPropagation(); openEdit(g); }}
                    className="hover:opacity-60 transition-opacity p-1"
                  >
                    <Pencil size={20} color="#7E7E7E" />
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); deleteGoal(g.id); }}
                    className="hover:opacity-60 transition-opacity p-1"
                  >
                    <Trash2 size={20} color="#111111" />
                  </button>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Alert Modal */}
      <Modal visible={!!alertMsg} onClose={() => setAlertMsg(null)} position="center">
        <h3 className="text-lg font-bold text-[#111111] mb-2">Notice</h3>
        <p className="text-[#7E7E7E] text-sm mb-5 whitespace-pre-line">{alertMsg}</p>
        <button onClick={() => setAlertMsg(null)} className="w-full bg-[#111111] text-white font-bold py-3.5 rounded-xl">
          OK
        </button>
      </Modal>

      {/* Add/Edit Goal Modal */}
      <Modal visible={modalVisible} onClose={() => setModalVisible(false)} position="bottom">
        <h3 className="text-lg font-bold text-[#111111] mb-4">{editingId ? 'Edit Goal' : 'New Goal'}</h3>

        <input
          className="w-full bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base mb-4"
          placeholder="Goal Name"
          value={name}
          onChange={e => setName(e.target.value)}
        />

        <div className="flex gap-2.5 mb-4">
          <input
            className="flex-[2] bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base"
            placeholder="Total"
            type="number"
            value={total}
            onChange={e => setTotal(e.target.value)}
          />
          <input
            className="flex-1 bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base"
            placeholder="Unit"
            value={unit}
            onChange={e => setUnit(e.target.value)}
          />
        </div>

        <button
          onClick={() => setDatePickerModal(true)}
          className="w-full bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-left mb-4"
        >
          <span className={end ? 'text-[#111111]' : 'text-[#A0A0A0]'}>{end || 'Select End Date'}</span>
        </button>

        <p className="text-base font-bold text-[#111111] mb-2">Split Method</p>
        <div className="flex bg-[#F4F4F4] rounded-xl p-1 mb-4">
          {(['even', 'custom'] as const).map(s => (
            <button
              key={s}
              onClick={() => setStyle(s)}
              className={`flex-1 py-2.5 rounded-lg font-bold text-sm transition-colors ${style === s ? 'bg-[#111111] text-white' : 'text-[#A0A0A0]'}`}
            >
              {s === 'even' ? 'Evenly' : 'Custom'}
            </button>
          ))}
        </div>

        {style === 'custom' && (
          <input
            className="w-full bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base mb-4"
            placeholder="Daily Amount"
            type="number"
            value={customQuota}
            onChange={e => setCustomQuota(e.target.value)}
          />
        )}

        <p className="text-base font-bold text-[#111111] mb-2">Theme Color</p>
        <div className="flex flex-wrap gap-2 mb-4">
          {PALETTE.map(c => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className="w-8 h-8 rounded-full transition-all"
              style={{
                backgroundColor: c,
                outline: color === c ? `3px solid #111111` : 'none',
                outlineOffset: '2px',
              }}
            />
          ))}
        </div>

        <p className="text-base font-bold text-[#111111] mb-2">Repeat Days</p>
        <div className="flex justify-between mb-6">
          {DAYS.map(day => (
            <button
              key={day}
              onClick={() => toggleDay(day)}
              className={`w-10 h-10 rounded-full font-bold text-sm transition-colors ${days.includes(day) ? 'bg-[#111111] text-white' : 'bg-[#F4F4F4] text-[#A0A0A0]'}`}
            >
              {day.slice(0, 2)}
            </button>
          ))}
        </div>

        <button onClick={handleSave} className="w-full bg-[#111111] text-white font-bold py-4 rounded-xl mb-2">
          Save Goal
        </button>
        <button onClick={() => { setModalVisible(false); resetForm(); }} className="w-full py-4 text-[#7E7E7E] font-bold">
          Cancel
        </button>
      </Modal>

      {/* Date Picker Modal */}
      <Modal visible={datePickerModal} onClose={() => setDatePickerModal(false)} position="center">
        <Calendar
          current={end || getKSTDateStr()}
          onDayPress={day => { setEnd(day.dateString); setDatePickerModal(false); }}
          markedDates={{ [end]: { selected: true, selectedColor: '#111111' } }}
        />
      </Modal>

      {/* Balance / Edit Schedule Modal */}
      <Modal visible={balanceModal} onClose={() => setBalanceModal(false)} position="center">
        <h3 className="text-lg font-bold text-[#111111] mb-3">Edit Schedule</h3>
        {pending !== 0 && (
          <div className="bg-[#F9F9F9] border-2 border-[#111111] rounded-xl px-4 py-3 mb-3 text-center">
            <span className="font-bold text-[#111111]">
              Leftover: {pending > 0 ? `+${pending}` : pending} {selGoal?.unit}
            </span>
          </div>
        )}
        <div className={`rounded-2xl overflow-hidden ${pending !== 0 ? 'border-2 border-[#111111]' : ''}`}>
          <Calendar
            key={`balance-${balanceKey}`}
            current={getKSTDateStr()}
            markedDates={markedForUpdate}
            dayComponent={({ date }) => {
              const q = localSchedule[date.dateString] || 0;
              return (
                <button
                  onClick={() => {
                    setEditDate(date.dateString);
                    setEditVal(q.toString());
                    setQuotaModal(true);
                  }}
                  className="w-11 h-11 rounded-xl flex flex-col items-center justify-center transition-colors mx-0.5"
                  style={{ backgroundColor: q > 0 ? selGoal?.color : '#F9F9F9' }}
                >
                  <span className={`text-[13px] font-medium ${q > 0 ? 'text-white font-bold' : 'text-[#7E7E7E]'}`}>
                    {date.day}
                  </span>
                  {q > 0 && <span className="text-white text-[11px] font-bold">{q}</span>}
                </button>
              );
            }}
          />
        </div>
        <button
          onClick={() => {
            if (pending !== 0) { setAlertMsg('Leftover must be 0.'); return; }
            if (selGoal) { updateGoalScheduleMap(selGoal.id, localSchedule); setBalanceModal(false); }
          }}
          className={`w-full font-bold py-4 rounded-xl mt-3 transition-colors ${pending !== 0 ? 'bg-[#D3D3D3] text-white' : 'bg-[#111111] text-white'}`}
        >
          Confirm
        </button>
        <button onClick={() => setBalanceModal(false)} className="w-full py-3.5 text-[#7E7E7E] font-bold">
          Close
        </button>
      </Modal>

      {/* Quota Edit Modal */}
      <Modal visible={quotaModal} onClose={() => setQuotaModal(false)} position="center">
        <h3 className="text-lg font-bold text-[#111111] mb-4">Set Amount for {editDate}</h3>
        <input
          className="w-full bg-[#F9F9F9] border border-[#EAEAEA] rounded-xl px-4 py-4 text-[#111111] text-base mb-4"
          type="number"
          value={editVal}
          onChange={e => setEditVal(e.target.value)}
          autoFocus
          onKeyDown={e => { if (e.key === 'Enter') submitQuotaEdit(); }}
        />
        <button onClick={submitQuotaEdit} className="w-full bg-[#111111] text-white font-bold py-4 rounded-xl">
          Update
        </button>
      </Modal>
    </div>
  );
}
