import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { Link } from 'react-router-dom';
import { Users, CheckCircle2, Clock, ListTodo, ArrowRight, Loader2 } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();

  // React Query lance les appels API et met les resultats en cache.
  const { data: groups = [], isLoading: lg } = useQuery({ queryKey: ['groups'], queryFn: api.getGroups });
  const { data: tasks = [], isLoading: lt } = useQuery({ queryKey: ['my-tasks'], queryFn: api.getMyTasks });

  if (lg || lt) return <div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  // Statistiques derivees localement a partir des taches chargees.
  const todoCount = tasks.filter(t => t.status === 'todo').length;
  const inProgressCount = tasks.filter(t => t.status === 'in_progress').length;
  const doneCount = tasks.filter(t => t.status === 'done').length;

  const stats = [
    { label: 'Mes groupes', value: groups.length, icon: Users, color: 'text-primary bg-primary/10' },
    { label: 'À faire', value: todoCount, icon: ListTodo, color: 'text-orange-500 bg-orange-500/10' },
    { label: 'En cours', value: inProgressCount, icon: Clock, color: 'text-blue-500 bg-blue-500/10' },
    { label: 'Terminées', value: doneCount, icon: CheckCircle2, color: 'text-green-500 bg-green-500/10' },
  ];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">Bonjour, {user?.full_name?.split(' ')[0] || 'là'} 👋</h1>
        <p className="text-muted-foreground mt-1">Voici un aperçu de vos projets</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map(stat => (
          <div key={stat.label} className="bg-card border border-border rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Mes groupes</h2>
          <Link to="/groups" className="text-sm text-primary hover:underline flex items-center gap-1">Voir tout <ArrowRight className="w-3 h-3" /></Link>
        </div>
        {groups.length === 0 ? (
          <div className="border-2 border-dashed border-border rounded-xl p-8 text-center">
            <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Aucun groupe — <Link to="/groups" className="text-primary hover:underline">en créer un</Link></p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.slice(0, 6).map(group => {
              const groupTasks = tasks.filter(t => t.group_id === group.id);
              const done = groupTasks.filter(t => t.status === 'done').length;
              const progress = groupTasks.length > 0 ? Math.round((done / groupTasks.length) * 100) : 0;
              return (
                <Link key={group.id} to={`/board?groupId=${group.id}`}>
                  <div className="bg-card border border-border rounded-xl p-4 hover:border-primary/50 transition-colors cursor-pointer group">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold group-hover:text-primary transition-colors">{group.name}</h3>
                      <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                    {group.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-1">{group.description}</p>}
                    <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                      <span>{groupTasks.length} tâches</span><span>{progress}% terminé</span>
                    </div>
                    <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Tâches récentes</h2>
        {tasks.length === 0 ? <p className="text-sm text-muted-foreground">Aucune tâche pour le moment</p> : (
          <div className="space-y-2">
            {tasks.slice(0, 8).map(task => (
              <div key={task.id} className="flex items-center gap-3 p-3 bg-card border border-border/50 rounded-lg">
                <div className={`w-2 h-2 rounded-full ${task.status === 'done' ? 'bg-green-500' : task.status === 'in_progress' ? 'bg-blue-500' : 'bg-orange-500'}`} />
                <span className="text-sm font-medium flex-1">{task.title}</span>
                <span className="text-xs text-muted-foreground">{task.group_name}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}