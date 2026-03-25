import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { ChevronLeft, ChevronRight, Loader2, Calendar } from 'lucide-react';
import { startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, subWeeks, format, isSameDay, isToday, parseISO, isSameWeek } from 'date-fns';
import { fr } from 'date-fns/locale';

const priorityConfig = {
  low: { border: 'border-l-emerald-500', dot: 'bg-orange-400' },
  medium: { border: 'border-l-amber-500', dot: 'bg-orange-400' },
  high: { border: 'border-l-rose-500', dot: 'bg-orange-400' },
};
const statusConfig = {
  todo: { dot: 'bg-orange-400', label: 'À faire' },
  in_progress: { dot: 'bg-blue-400', label: 'En cours' },
  done: { dot: 'bg-emerald-400', label: 'Terminé' },
};

export default function Schedule() {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const { data: tasks = [], isLoading } = useQuery({ queryKey: ['my-tasks'], queryFn: api.getMyTasks });
  const { data: groups = [] } = useQuery({ queryKey: ['groups'], queryFn: api.getGroups });

  // Separation utile pour l'affichage :
  // - taches planifiees dans le calendrier
  // - taches sans date, affichees a part
  const tasksWithDate = tasks.filter(t => t.due_date);
  const tasksWithout = tasks.filter(t => !t.due_date && t.status !== 'done');

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
  // parseISO evite les problemes de comparaison date-string.
  const getTasksForDay = (day) => tasksWithDate.filter(t => isSameDay(parseISO(t.due_date), day));
  const weekTasks = tasksWithDate.filter(t => isSameWeek(parseISO(t.due_date), currentWeek, { weekStartsOn: 1 }));

  if (isLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div><h1 className="text-3xl font-bold">Emploi du temps</h1><p className="text-muted-foreground mt-1">Vue hebdomadaire de vos tâches</p></div>
        <div className="flex items-center gap-3">
          <button onClick={() => setCurrentWeek(subWeeks(currentWeek, 1))} className="p-2 rounded-lg border border-border hover:bg-secondary transition-colors"><ChevronLeft className="w-4 h-4" /></button>
          <button onClick={() => setCurrentWeek(new Date())} className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">Aujourd'hui</button>
          <span className="text-sm font-semibold w-52 text-center capitalize">
            {format(weekStart, 'd MMM', { locale: fr })} – {format(weekEnd, 'd MMM yyyy', { locale: fr })}
          </span>
          <button onClick={() => setCurrentWeek(addWeeks(currentWeek, 1))} className="p-2 rounded-lg border border-border hover:bg-secondary transition-colors"><ChevronRight className="w-4 h-4" /></button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {['todo', 'in_progress', 'done'].map(s => {
          const count = weekTasks.filter(t => t.status === s).length;
          const cfg = statusConfig[s];
          return (
            <div key={s} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${cfg.dot}`} />
              <div><p className="text-xl font-bold">{count}</p><p className="text-xs text-muted-foreground">{cfg.label} cette semaine</p></div>
            </div>
          );
        })}
      </div>

      <div className="bg-card border border-border rounded-2xl overflow-hidden mb-6">
        <div className="grid grid-cols-7 border-b border-border">
          {days.map(day => (
            <div key={day.toISOString()} className={`p-4 text-center border-r border-border last:border-r-0 ${isToday(day) ? 'bg-primary/10' : ''}`}>
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{format(day, 'EEE', { locale: fr })}</p>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center mx-auto text-sm font-semibold ${isToday(day) ? 'bg-primary text-white' : ''}`}>{format(day, 'd')}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 min-h-[320px]">
          {days.map(day => {
            const dayTasks = getTasksForDay(day);
            return (
              <div key={day.toISOString()} className={`p-2 border-r border-border last:border-r-0 min-h-[320px] ${isToday(day) ? 'bg-primary/5' : ''}`}>
                {dayTasks.length === 0
                  ? <div className="h-full flex items-center justify-center"><span className="text-xs text-muted-foreground/30">—</span></div>
                  : <div className="space-y-1.5">{dayTasks.map(task => {
                    const p = priorityConfig[task.priority] || priorityConfig.medium;
                    const s = statusConfig[task.status] || statusConfig.todo;
                    const group = groups.find(g => g.id === task.group_id);
                    return (
                      <div key={task.id} className={`p-2 rounded-lg bg-secondary border-l-2 ${p.border} hover:bg-muted transition-colors`}>
                        <div className="flex items-start gap-1.5">
                          <div className={`w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0 ${s.dot}`} />
                          <div className="min-w-0">
                            <p className={`text-xs font-medium leading-snug truncate ${task.status === 'done' ? 'line-through text-muted-foreground' : ''}`}>{task.title}</p>
                            {group && <p className="text-[10px] text-muted-foreground truncate mt-0.5">{group.name}</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}</div>
                }
              </div>
            );
          })}
        </div>
      </div>

      {tasksWithout.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-2"><Calendar className="w-4 h-4" />Tâches sans date ({tasksWithout.length})</h2>
          <div className="flex flex-wrap gap-2">
            {tasksWithout.map(task => {
              const p = priorityConfig[task.priority] || priorityConfig.medium;
              const s = statusConfig[task.status] || statusConfig.todo;
              const group = groups.find(g => g.id === task.group_id);
              return (
                <div key={task.id} className={`px-3 py-1.5 rounded-lg bg-card border border-border border-l-2 ${p.border} flex items-center gap-2`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                  <span className="text-xs font-medium">{task.title}</span>
                  {group && <span className="text-[10px] text-muted-foreground">• {group.name}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}