import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Link } from 'react-router-dom';
import { Loader2, ArrowLeft, Plus, Users, Flag, Calendar, X, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const columns = [
  { id: 'todo', title: 'À faire', color: 'bg-orange-500' },
  { id: 'in_progress', title: 'En cours', color: 'bg-blue-500' },
  { id: 'done', title: 'Terminé', color: 'bg-green-500' },
];

const priorityConfig = {
  low: { label: 'Faible', cls: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10' },
  medium: { label: 'Moyen', cls: 'text-amber-400 border-amber-400/30 bg-amber-400/10' },
  high: { label: 'Urgent', cls: 'text-rose-400 border-rose-400/30 bg-rose-400/10' },
};

// Modale reutilisable pour creation et edition de tache.
function TaskModal({ mode, task, status, groupId, members, onClose }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState(task?.title || '');
  const [desc, setDesc] = useState(task?.description || '');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [st, setSt] = useState(task?.status || status);
  const [assignedEmail, setAssignedEmail] = useState(task?.assigned_email || '');
  const [dueDate, setDueDate] = useState(task?.due_date?.split('T')[0] || '');

  const saveMut = useMutation({
    mutationFn: () => mode === 'create'
      ? api.createTask(groupId, { title, description: desc, status: st, priority, assigned_to_email: assignedEmail || undefined, due_date: dueDate || undefined })
      : api.updateTask(task.id, { title, description: desc, status: st, priority, assigned_to_email: assignedEmail || undefined, due_date: dueDate || undefined }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks', groupId] }); qc.invalidateQueries({ queryKey: ['my-tasks'] }); onClose(); }
  });
  const deleteMut = useMutation({
    mutationFn: () => api.deleteTask(task.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['tasks', groupId] }); qc.invalidateQueries({ queryKey: ['my-tasks'] }); onClose(); }
  });

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
        <div className="flex justify-between mb-4">
          <h2 className="text-lg font-bold">{mode === 'create' ? 'Nouvelle tâche' : 'Modifier la tâche'}</h2>
          <button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); saveMut.mutate(); }} className="space-y-4">
          <div><label className="block text-sm font-medium mb-1.5">Titre</label>
            <input value={title} onChange={e => setTitle(e.target.value)} required className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" /></div>
          <div><label className="block text-sm font-medium mb-1.5">Description</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium mb-1.5">Statut</label>
              <select value={st} onChange={e => setSt(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none">
                <option value="todo">À faire</option><option value="in_progress">En cours</option><option value="done">Terminé</option>
              </select></div>
            <div><label className="block text-sm font-medium mb-1.5">Priorité</label>
              <select value={priority} onChange={e => setPriority(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none">
                <option value="low">Faible</option><option value="medium">Moyen</option><option value="high">Urgent</option>
              </select></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-sm font-medium mb-1.5">Date limite</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none" /></div>
            <div><label className="block text-sm font-medium mb-1.5">Assigner à</label>
              <select value={assignedEmail} onChange={e => setAssignedEmail(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none">
                <option value="">Non assigné</option>
                {members.map(m => <option key={m.id} value={m.email}>{m.full_name}</option>)}
              </select></div>
          </div>
          <div className="flex justify-between pt-2">
            {mode === 'edit' ? (
              <button type="button" onClick={() => deleteMut.mutate()} className="flex items-center gap-1.5 text-sm text-destructive hover:opacity-80 transition-opacity">
                {deleteMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}Supprimer
              </button>
            ) : <div />}
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">Annuler</button>
              <button type="submit" disabled={!title.trim() || saveMut.isPending} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2">
                {saveMut.isPending && <Loader2 className="w-4 h-4 animate-spin" />}{mode === 'create' ? 'Créer' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Board() {
  // On lit groupId dans l'URL (?groupId=...) pour savoir quel tableau afficher.
  const urlParams = new URLSearchParams(window.location.search);
  const groupId = urlParams.get('groupId');
  const qc = useQueryClient();
  const [modal, setModal] = useState(null); // { mode: 'create'|'edit', task?, status? }
  const [showMembers, setShowMembers] = useState(false);

  const { data: groups = [] } = useQuery({ queryKey: ['groups'], queryFn: api.getGroups });
  const group = groups.find(g => g.id === groupId);

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', groupId],
    queryFn: () => api.getGroupTasks(groupId),
    enabled: !!groupId,
  });

  const { data: members = [] } = useQuery({
    queryKey: ['members', groupId],
    queryFn: () => api.getMembers(groupId),
    enabled: !!groupId,
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => api.updateTask(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tasks', groupId] }),
  });

  // Logique drag-and-drop :
  // 1) verifie si le deplacement est valide
  // 2) met a jour l'UI immediatement (optimistic update)
  // 3) envoie la mise a jour au serveur
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const { draggableId, destination, source } = result;
    const newStatus = destination.droppableId;
    const task = tasks.find(t => t.id === draggableId);
    if (!task || (task.status === newStatus && source.index === destination.index)) return;
    qc.setQueryData(['tasks', groupId], old => (old || []).map(t => t.id === draggableId ? { ...t, status: newStatus } : t));
    updateMut.mutate({ id: task.id, data: { status: newStatus, position: destination.index } });
  };

  if (!groupId) return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center"><p className="text-muted-foreground mb-4">Aucun groupe sélectionné</p>
        <Link to="/groups"><button className="px-4 py-2 rounded-lg bg-primary text-white text-sm">Voir mes groupes</button></Link></div>
    </div>
  );

  if (isLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="h-screen flex flex-col">
      <div className="px-6 py-4 border-b border-border bg-card flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/groups"><button className="p-2 rounded-lg hover:bg-secondary transition-colors"><ArrowLeft className="w-4 h-4" /></button></Link>
          <div>
            <h1 className="text-xl font-bold">{group?.name || 'Tableau'}</h1>
            {group?.description && <p className="text-xs text-muted-foreground">{group.description}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2 mr-2">
            {members.slice(0, 4).map(m => (
              <div key={m.id} className="w-7 h-7 rounded-full bg-primary/20 border-2 border-card flex items-center justify-center text-xs font-semibold text-primary" title={m.full_name}>
                {m.full_name?.[0]?.toUpperCase()}
              </div>
            ))}
          </div>
          <button onClick={() => setShowMembers(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">
            <Users className="w-3.5 h-3.5" />Membres
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto p-6">
        <DragDropContext onDragEnd={handleDragEnd}>
          <div className="flex gap-5 h-full min-w-max">
            {columns.map(col => {
              const colTasks = tasks.filter(t => t.status === col.id);
              return (
                <div key={col.id} className="w-80 flex-shrink-0 flex flex-col">
                  <div className="flex items-center justify-between mb-3 px-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${col.color}`} />
                      <h3 className="text-sm font-semibold">{col.title}</h3>
                      <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">{colTasks.length}</span>
                    </div>
                    <button onClick={() => setModal({ mode: 'create', status: col.id })} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <Droppable droppableId={col.id}>
                    {(provided, snapshot) => (
                      <div ref={provided.innerRef} {...provided.droppableProps}
                        className={`flex-1 space-y-2 p-2 rounded-xl transition-colors min-h-[200px] ${snapshot.isDraggingOver ? 'bg-primary/5 border-2 border-dashed border-primary/30' : 'bg-secondary/30'}`}>
                        {colTasks.map((task, idx) => {
                          const p = priorityConfig[task.priority] || priorityConfig.medium;
                          return (
                            <Draggable key={task.id} draggableId={task.id} index={idx}>
                              {(provided, snapshot) => (
                                <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}>
                                  <div onClick={() => setModal({ mode: 'edit', task })}
                                    className={`bg-card border border-border rounded-xl p-3 cursor-pointer hover:border-primary/40 transition-all space-y-2 ${snapshot.isDragging ? 'shadow-xl rotate-1 scale-105' : ''}`}>
                                    <p className="text-sm font-medium leading-snug">{task.title}</p>
                                    {task.description && <p className="text-xs text-muted-foreground line-clamp-2">{task.description}</p>}
                                    <div className="flex flex-wrap gap-1.5">
                                      <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border ${p.cls}`}>
                                        <Flag className="w-2.5 h-2.5" />{p.label}
                                      </span>
                                      {task.due_date && (
                                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border border-border text-muted-foreground">
                                          <Calendar className="w-2.5 h-2.5" />{format(new Date(task.due_date), 'd MMM', { locale: fr })}
                                        </span>
                                      )}
                                    </div>
                                    {task.assigned_name && (
                                      <div className="flex items-center gap-1.5 pt-0.5">
                                        <div className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary">{task.assigned_name?.[0]?.toUpperCase()}</div>
                                        <span className="text-[11px] text-muted-foreground">{task.assigned_name}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </Draggable>
                          );
                        })}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              );
            })}
          </div>
        </DragDropContext>
      </div>

      {modal && <TaskModal {...modal} groupId={groupId} members={members} onClose={() => setModal(null)} />}
      {showMembers && group && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-lg">
            <div className="flex justify-between mb-4"><h2 className="text-lg font-bold">Membres — {group.name}</h2><button onClick={() => setShowMembers(false)}><X className="w-5 h-5 text-muted-foreground" /></button></div>
            <div className="space-y-2">{members.map(m => (
              <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">{m.full_name?.[0]?.toUpperCase()}</div>
                <div><p className="text-sm font-medium">{m.full_name}</p><p className="text-xs text-muted-foreground">{m.email}</p></div>
              </div>
            ))}</div>
          </div>
        </div>
      )}
    </div>
  );
}