import type { Metadata } from 'next';
import './globals.css';
import { GoalsProvider } from '@/context/GoalsContext';
import TabBar from '@/components/TabBar';

export const metadata: Metadata = {
  title: 'Daily Planner',
  description: 'Your personal study and goal tracker',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <GoalsProvider>
          <main className="max-w-lg mx-auto min-h-screen bg-[#FAFAFA] pb-20">
            {children}
          </main>
          <TabBar />
        </GoalsProvider>
      </body>
    </html>
  );
}
