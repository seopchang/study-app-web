'use client';
import React, { createContext, useState, useEffect, useContext } from 'react';

export const getKSTDateStr = (date = new Date()): string => {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const kst = new Date(utc + 3600000 * 9);
  return `${kst.getFullYear()}-${String(kst.getMonth() + 1).padStart(2, '0')}-${String(kst.getDate()).padStart(2, '0')}`;
};

export const PALETTE = [
  '#FF6B6B', '#FF9F43', '#FDCB6E', '#1DD1A1', '#00D2D3',
  '#48DBFB', '#54A0FF', '#5F27CD', '#8E44AD', '#FD79A8',
  '#FF9FF3', '#F368E0', '#FF4757', '#FFA502', '#2ED573',
  '#7BED9F', '#70A1FF', '#5352ED', '#3742FA', '#A4B0BE',
];

export interface Goal {
  id: string;
  name: string;
  total: number;
  unit: string;
  endDate: string;
  days: string[];
  color: string;
  distributionStyle: string;
  customDailyQuota: number;
  scheduleMap: Record<string, number>;
  currentMap: Record<string, number>;
  current: number;
}

export interface Memo {
  id: string;
  text: string;
  completed: boolean;
}

export interface DDay {
  id: string;
  name: string;
  date: string;
}

interface GoalsContextType {
  goals: Goal[];
  memos: Record<string, Memo[]>;
  ddays: DDay[];
  setDdays: (d: DDay[] | ((prev: DDay[]) => DDay[])) => void;
  addGoal: (data: Omit<Goal, 'id' | 'scheduleMap' | 'currentMap' | 'current'>) => void;
  updateGoal: (id: string, data: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  updateGoalCurrent: (id: string, date: string, amount: number) => void;
  updateGoalScheduleMap: (id: string, newScheduleMap: Record<string, number>) => void;
  addMemo: (date: string, text: string) => void;
  deleteMemo: (date: string, id: string) => void;
  toggleMemo: (date: string, id: string) => void;
}

export const GoalsContext = createContext<GoalsContextType | null>(null);

export const useGoals = () => {
  const ctx = useContext(GoalsContext);
  if (!ctx) throw new Error('useGoals must be used within GoalsProvider');
  return ctx;
};

const distribute = (
  amount: number,
  startStr: string,
  endStr: string,
  daysArr: string[],
  style: string,
  customDailyQuota: number
): Record<string, number> => {
  const map: Record<string, number> = {};
  if (!endStr || !daysArr || daysArr.length === 0) return map;

  const activeDates: string[] = [];
  const [ey, em, ed] = endStr.split('-').map(Number);
  const end = new Date(ey, em - 1, ed);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const temp = new Date(startStr);
  temp.setHours(0, 0, 0, 0);
  while (temp <= end) {
    if (daysArr.includes(dayNames[temp.getDay()])) activeDates.push(getKSTDateStr(temp));
    temp.setDate(temp.getDate() + 1);
  }
  activeDates.sort();

  let rem = amount;
  if (activeDates.length > 0 && rem > 0) {
    if (style === 'custom') {
      activeDates.forEach(date => {
        const alloc = Math.min(rem, customDailyQuota || 0);
        map[date] = alloc;
        rem -= alloc;
      });
    } else {
      const base = Math.floor(rem / activeDates.length);
      const remainder = rem % activeDates.length;
      activeDates.forEach((date, idx) => {
        map[date] = idx < remainder ? base + 1 : base;
      });
    }
  } else {
    activeDates.forEach(date => { map[date] = 0; });
  }
  return map;
};

export const GoalsProvider = ({ children }: { children: React.ReactNode }) => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [memos, setMemos] = useState<Record<string, Memo[]>>({});
  const [ddays, setDdays] = useState<DDay[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    try {
      const g = localStorage.getItem('goals');
      const m = localStorage.getItem('memos');
      const d = localStorage.getItem('ddays');
      if (g) setGoals(JSON.parse(g));
      if (m) setMemos(JSON.parse(m));
      if (d) setDdays(JSON.parse(d));
    } catch {}
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem('goals', JSON.stringify(goals));
    localStorage.setItem('memos', JSON.stringify(memos));
    localStorage.setItem('ddays', JSON.stringify(ddays));
  }, [goals, memos, ddays, isLoaded]);

  const processedGoals: Goal[] = goals.map(g => {
    let currentTotal = 0;
    const clampedCurrentMap: Record<string, number> = {};
    Object.keys(g.currentMap || {}).forEach(date => {
      const max = Number(g.scheduleMap?.[date] || 0);
      const actual = Number(g.currentMap[date] || 0);
      const clamped = Math.min(actual, max);
      clampedCurrentMap[date] = clamped;
      currentTotal += clamped;
    });
    return { ...g, currentMap: clampedCurrentMap, current: currentTotal };
  });

  const value: GoalsContextType = {
    goals: processedGoals,
    memos,
    ddays,
    setDdays: (d) => setDdays(typeof d === 'function' ? d(ddays) : d),

    addGoal: (data) => {
      const scheduleMap = distribute(data.total, getKSTDateStr(), data.endDate, data.days, data.distributionStyle, data.customDailyQuota);
      setGoals(prev => [...prev, { ...data, id: Date.now().toString(), currentMap: {}, scheduleMap, current: 0 }]);
    },

    updateGoal: (id, data) => {
      setGoals(prev => prev.map(g => {
        if (g.id !== id) return g;
        const todayKST = getKSTDateStr();
        const pastScheduleMap: Record<string, number> = {};
        let pastAllocated = 0;
        Object.keys(g.scheduleMap || {}).forEach(d => {
          if (d < todayKST) { pastScheduleMap[d] = g.scheduleMap[d]; pastAllocated += g.scheduleMap[d]; }
        });
        const remainingTotal = Math.max(0, (data.total ?? g.total) - pastAllocated);
        const futureMap = distribute(remainingTotal, todayKST, data.endDate ?? g.endDate, data.days ?? g.days, data.distributionStyle ?? g.distributionStyle, data.customDailyQuota ?? g.customDailyQuota);
        return { ...g, ...data, scheduleMap: { ...pastScheduleMap, ...futureMap } };
      }));
    },

    deleteGoal: (id) => setGoals(prev => prev.filter(g => g.id !== id)),

    updateGoalCurrent: (id, date, amount) => {
      setGoals(prev => prev.map(g => {
        if (g.id !== id) return g;
        const scheduled = Number(g.scheduleMap[date] || 0);
        const old = Number(g.currentMap?.[date] || 0);
        const next = Math.max(0, Math.min(scheduled, old + amount));
        if (next === old) return g;
        return { ...g, currentMap: { ...g.currentMap, [date]: next } };
      }));
    },

    updateGoalScheduleMap: (id, newScheduleMap) => {
      setGoals(prev => prev.map(g => g.id === id ? { ...g, scheduleMap: newScheduleMap } : g));
    },

    addMemo: (date, text) => setMemos(prev => ({
      ...prev, [date]: [...(prev[date] || []), { id: Date.now().toString(), text, completed: false }]
    })),

    deleteMemo: (date, id) => setMemos(prev => ({
      ...prev, [date]: (prev[date] || []).filter(m => m.id !== id)
    })),

    toggleMemo: (date, id) => setMemos(prev => ({
      ...prev, [date]: (prev[date] || []).map(m => m.id === id ? { ...m, completed: !m.completed } : m)
    })),
  };

  return <GoalsContext.Provider value={value}>{children}</GoalsContext.Provider>;
};
