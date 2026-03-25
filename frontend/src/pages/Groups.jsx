import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuth } from '../lib/AuthContext';
import { Link } from 'react-router-dom';
import { Plus, Loader2, Users, ArrowRight, Trash2, UserPlus, Crown, Shield, User, X } from 'lucide-react';

// Fenetre modale de creation de groupe.
function CreateGroupModal({ onClose }) {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const mut = useMutation({
    mutationFn: () => api.createGroup({ name, description: desc }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['groups'] }); onClose(); }
  });
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
        <div className="flex justify-between mb-4"><h2 className="text-lg font-bold">Nouveau groupe</h2><button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button></div>
        <form onSubmit={e => { e.preventDefault(); mut.mutate(); }} className="space-y-4">
          <div><label className="block text-sm font-medium mb-1.5">Nom</label>
            <input value={name} onChange={e => setName(e.target.value)} required className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" placeholder="Ex: Projet Web" /></div>
          <div><label className="block text-sm font-medium mb-1.5">Description</label>
            <textarea value={desc} onChange={e => setDesc(e.target.value)} rows={3} className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" placeholder="Description..." /></div>
          <div className="flex gap-2 justify-end">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">Annuler</button>
            <button type="submit" disabled={!name.trim() || mut.isPending} className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2">
              {mut.isPending && <Loader2 className="w-4 h-4 animate-spin" />}Créer</button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Fenetre modale de gestion des membres d'un groupe.
function MembersModal({ group, onClose }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [email, setEmail] = useState('');
  const { data: members = [], isLoading } = useQuery({ queryKey: ['members', group.id], queryFn: () => api.getMembers(group.id) });
  // A chaque mutation, on invalide le cache pour recharger la liste depuis l'API.
  const addMut = useMutation({ mutationFn: () => api.addMember(group.id, email), onSuccess: () => { qc.invalidateQueries({ queryKey: ['members', group.id] }); setEmail(''); } });
  const removeMut = useMutation({ mutationFn: (mid) => api.removeMember(group.id, mid), onSuccess: () => qc.invalidateQueries({ queryKey: ['members', group.id] }) });
  const isOwner = group.owner_id === user?.id;
  const roleIcons = { owner: Crown, admin: Shield, member: User };
  const roleLabels = { owner: 'Propriétaire', admin: 'Admin', member: 'Membre' };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-lg">
        <div className="flex justify-between mb-4"><h2 className="text-lg font-bold">Membres — {group.name}</h2><button onClick={onClose}><X className="w-5 h-5 text-muted-foreground" /></button></div>
        {isOwner && (
          <form onSubmit={e => { e.preventDefault(); addMut.mutate(); }} className="flex gap-2 mb-4">
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="Email du membre" className="flex-1 px-3 py-2 rounded-lg bg-secondary border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
            <button type="submit" disabled={!email || addMut.isPending} className="p-2 rounded-lg bg-primary text-white disabled:opacity-50">
              {addMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
            </button>
          </form>
        )}
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {isLoading ? <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            : members.map(m => {
              const RoleIcon = roleIcons[m.role] || User;
              return (
                <div key={m.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">{m.full_name?.[0]?.toUpperCase()}</div>
                  <div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{m.full_name}</p><p className="text-xs text-muted-foreground truncate">{m.email}</p></div>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground border border-border px-2 py-1 rounded-md"><RoleIcon className="w-3 h-3" />{roleLabels[m.role]}</span>
                  {isOwner && m.role !== 'owner' && (
                    <button onClick={() => removeMut.mutate(m.id)} className="text-muted-foreground hover:text-destructive transition-colors p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

export default function Groups() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [membersGroup, setMembersGroup] = useState(null);
  const [deleteGroup, setDeleteGroup] = useState(null);
  const { data: groups = [], isLoading } = useQuery({ queryKey: ['groups'], queryFn: api.getGroups });
  const { data: tasks = [] } = useQuery({ queryKey: ['my-tasks'], queryFn: api.getMyTasks });

  // Suppression protegee par confirmation (popup) pour eviter les clics accidentels.
  const deleteMut = useMutation({
    mutationFn: (id) => api.deleteGroup(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['groups'] }); setDeleteGroup(null); }
  });

  if (isLoading) return <div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div><h1 className="text-3xl font-bold">Groupes</h1><p className="text-muted-foreground mt-1">Gérez vos groupes de travail</p></div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" />Nouveau groupe
        </button>
      </div>

      {groups.length === 0 ? (
        <div className="border-2 border-dashed border-border rounded-xl p-12 text-center">
          <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">Aucun groupe</h3>
          <p className="text-muted-foreground mb-4">Créez votre premier groupe pour commencer</p>
          <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium mx-auto hover:bg-primary/90 transition-colors"><Plus className="w-4 h-4" />Créer un groupe</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map(group => {
            const taskCount = tasks.filter(t => t.group_id === group.id).length;
            const isOwner = group.owner_id === user?.id;
            return (
              <div key={group.id} className="bg-card border border-border rounded-xl p-4 hover:border-primary/30 transition-colors">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold">{group.name}</h3>
                  {isOwner && <button onClick={() => setDeleteGroup(group)} className="text-muted-foreground hover:text-destructive transition-colors p-1"><Trash2 className="w-3.5 h-3.5" /></button>}
                </div>
                {group.description && <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{group.description}</p>}
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
                  <span>{group.member_count} membre{group.member_count > 1 ? 's' : ''}</span>
                  <span>{taskCount} tâche{taskCount > 1 ? 's' : ''}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setMembersGroup(group)} className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg border border-border text-xs hover:bg-secondary transition-colors"><Users className="w-3 h-3" />Membres</button>
                  <Link to={`/board?groupId=${group.id}`} className="flex-1">
                    <button className="w-full flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-primary text-white text-xs hover:bg-primary/90 transition-colors">Tableau<ArrowRight className="w-3 h-3" /></button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreate && <CreateGroupModal onClose={() => setShowCreate(false)} />}
      {membersGroup && <MembersModal group={membersGroup} onClose={() => setMembersGroup(null)} />}

      {deleteGroup && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold mb-2">Supprimer le groupe ?</h2>
            <p className="text-sm text-muted-foreground mb-6">Cette action supprimera "{deleteGroup.name}" ainsi que toutes ses tâches et membres. Irréversible.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setDeleteGroup(null)} className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors">Annuler</button>
              <button onClick={() => deleteMut.mutate(deleteGroup.id)} disabled={deleteMut.isPending} className="px-4 py-2 rounded-lg bg-destructive text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2">
                {deleteMut.isPending && <Loader2 className="w-4 h-4 animate-spin" />}Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}