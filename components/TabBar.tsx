'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Calendar, ListChecks } from 'lucide-react';

const tabs = [
  { href: '/', label: '홈', Icon: Home },
  { href: '/weekly', label: '계획표', Icon: Calendar },
  { href: '/goals', label: '목표 관리', Icon: ListChecks },
];

export default function TabBar() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-[#F1F5F9] z-50">
      <div className="max-w-lg mx-auto flex">
        {tabs.map(({ href, label, Icon }) => {
          const active = pathname === href;
          return (
            <Link key={href} href={href} className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors">
              <Icon size={22} color={active ? '#111111' : '#94A3B8'} strokeWidth={active ? 2.5 : 1.8} />
              <span className={`text-xs font-semibold ${active ? 'text-[#111111]' : 'text-[#94A3B8]'}`}>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
