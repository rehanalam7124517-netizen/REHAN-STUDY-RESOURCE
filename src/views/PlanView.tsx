import React, { useState, useEffect } from 'react';
import { Search } from 'lucide-react';
import type { PlanDay, StudentId, StudentProfile } from '../types';
import { PlanDayCard } from '../components/PlanDayCard';
import { PlanDayModal } from '../components/PlanDayModal';
import { ConsistencyGrid } from '../components/ConsistencyGrid';
import { getPlanDays, updatePlanDay } from '../services/planService';

interface PlanViewProps {
  activeStudent: StudentId;
  profile: StudentProfile;
  onRefreshStats: () => void;
}

export const PlanView: React.FC<PlanViewProps> = ({
  activeStudent,
  profile,
  onRefreshStats,
}) => {
  const [planDays, setPlanDays] = useState<PlanDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<PlanDay | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'NOT STARTED' | 'IN PROGRESS' | 'COMPLETED'>('ALL');

  useEffect(() => {
    loadPlan();
  }, [activeStudent]);

  const loadPlan = async () => {
    const days = await getPlanDays(activeStudent);
    setPlanDays(days);
  };

  const handleEditDay = (day: PlanDay) => {
    setSelectedDay(day);
    setIsModalOpen(true);
  };

  const handleSaveDay = async (updatedDay: PlanDay) => {
    await updatePlanDay(activeStudent, updatedDay);
    await loadPlan();
    onRefreshStats();
  };

  const filteredDays = planDays.filter((d) => {
    const matchSearch =
      d.chapter.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `day ${d.day}`.toLowerCase().includes(searchQuery.toLowerCase());

    const matchStatus = statusFilter === 'ALL' || d.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const completedCount = planDays.filter((d) => d.status === 'COMPLETED').length;
  const inProgressCount = planDays.filter((d) => d.status === 'IN PROGRESS').length;

  return (
    <div className="space-y-4">
      <ConsistencyGrid
        planDays={planDays}
        onSelectDay={handleEditDay}
      />

      {/* Search & Segmented Filter */}
      <section className="apple-card p-5 space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
              30-Day Curriculum · {profile.exam}
            </h3>
            <p className="text-[13px] text-[#8E8E93] mt-0.5 tabular-nums">
              {completedCount} of 30 completed · {inProgressCount} in progress
            </p>
          </div>
        </div>

        {/* iOS Search Field */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chapter, subject, or Day..."
            className="apple-input w-full min-h-[42px] pl-10 pr-3.5 text-[14px] placeholder:text-[#8E8E93]"
          />
        </div>

        {/* iOS Segmented Filter */}
        <div className="p-[3px] bg-[#767680]/[0.12] rounded-[12px] grid grid-cols-4 gap-[3px]">
          {(['ALL', 'NOT STARTED', 'IN PROGRESS', 'COMPLETED'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`min-h-[34px] px-2 rounded-[9px] text-[12px] font-semibold transition-all whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                  : 'text-[#636366] hover:text-[#1C1C1E]'
              }`}
            >
              {st === 'NOT STARTED' ? 'Pending' : st === 'IN PROGRESS' ? 'Active' : st === 'COMPLETED' ? 'Done' : 'All'}
            </button>
          ))}
        </div>
      </section>

      {/* Days Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {filteredDays.length === 0 ? (
          <div className="apple-card p-8 text-center md:col-span-2">
            <p className="text-[15px] font-semibold text-[#1C1C1E]">
              No matching curriculum days
            </p>
            <p className="text-[13px] text-[#8E8E93] mt-1">
              Try adjusting your search or status filter.
            </p>
          </div>
        ) : (
          filteredDays.map((day) => (
            <PlanDayCard
              key={day.day}
              planDay={day}
              onEdit={() => handleEditDay(day)}
            />
          ))
        )}
      </div>

      <PlanDayModal
        day={selectedDay}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDay}
        availableSubjects={profile.subjects}
      />
    </div>
  );
};
