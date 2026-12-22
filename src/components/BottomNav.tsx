import React from 'react';
import { Home, CalendarCheck, CalendarRange, BarChart2, BookOpen, Settings } from 'lucide-react';

export type NavTab = 'home' | 'today' | 'plan' | 'progress' | 'notes' | 'settings';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  const tabs = [
    { id: 'home' as NavTab, label: 'Overview', icon: Home },
    { id: 'today' as NavTab, label: 'Today', icon: CalendarCheck },
    { id: 'plan' as NavTab, label: 'Plan', icon: CalendarRange },
    { id: 'progress' as NavTab, label: 'Analytics', icon: BarChart2 },
    { id: 'notes' as NavTab, label: 'Notes', icon: BookOpen },
    { id: 'settings' as NavTab, label: 'Settings', icon: Settings },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 apple-glass-white border-t border-black/[0.08] safe-bottom">
      <div className="max-w-5xl mx-auto px-2 sm:px-6 h-14 flex items-center justify-around">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex-1 min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors duration-150 active:scale-[0.96] ${
                isActive ? 'text-[#007AFF]' : 'text-[#8E8E93] hover:text-[#3A3A3C]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon
                className={`w-[21px] h-[21px] transition-transform duration-150 ${
                  isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'
                }`}
              />
              <span className={`text-[10px] tracking-tight leading-none whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
