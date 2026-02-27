'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { Project } from '@/lib/types'
import { useProjects, useClients, useTimeEntries } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function ProjectenPage() {
  const { data: projects, loading: loadingProjects, save: saveProject, remove: deleteProject } = useProjects()
  const { data: clients } = useClients()
  const { data: timeEntries } = useTimeEntries()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    clientId: '',
    description: '',
    status: 'active' as 'active' | 'completed' | 'on-hold',
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: '',
    budget: '',
  })

  const resetForm = () => {
    setFormData({
      name: '',
      clientId: '',
      description: '',
      status: 'active',
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: '',
      budget: '',
    })
    setEditingProject(null)
  }

  const openModal = (project?: Project) => {
    if (project) {
      setEditingProject(project)
      setFormData({
        name: project.name,
        clientId: project.clientId,
        description: project.description,
        status: project.status,
        startDate: project.startDate,
        endDate: project.endDate || '',
        budget: project.budget?.toString() || '',
      })
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find(c => c.id === formData.clientId)

    const project: Project = {
      id: editingProject?.id || uuidv4(),
      name: formData.name,
      clientId: formData.clientId,
      clientName: client?.name || '',
      description: formData.description,
      status: formData.status,
      startDate: formData.startDate,
      endDate: formData.endDate || undefined,
      budget: formData.budget ? parseFloat(formData.budget) : undefined,
    }

    await saveProject(project)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je dit project wilt verwijderen?')) {
      await deleteProject(id)
    }
  }

  const getProjectStats = (projectId: string) => {
    const projectTimeEntries = timeEntries.filter(t => t.projectName === projects.find(p => p.id === projectId)?.name)
    const hours = projectTimeEntries.reduce((sum: number, t) => sum + t.hours, 0)
    const revenue = projectTimeEntries.reduce((sum: number, t) => sum + t.total, 0)
    return { hours, revenue }
  }

  const statusColors = {
    'active': 'bg-green-100 text-green-700',
    'completed': 'bg-blue-100 text-blue-700',
    'on-hold': 'bg-yellow-100 text-yellow-700',
  }

  const statusLabels = {
    'active': 'Actief',
    'completed': 'Afgerond',
    'on-hold': 'On hold',
  }

  if (loadingProjects) {
    return <div className="text-center py-8">Laden...</div>
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Projecten</h1>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuw project
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.length === 0 ? (
          <div className="col-span-full bg-white rounded-xl p-8 text-center text-gray-500 shadow-sm border border-gray-100">
            Nog geen projecten. Klik op &quot;Nieuw project&quot; om te beginnen.
          </div>
        ) : (
          projects.map(project => {
            const stats = getProjectStats(project.id)
            return (
              <div
                key={project.id}
                className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow cursor-pointer"
                onClick={() => openModal(project)}
              >
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h3 className="font-semibold text-lg">{project.name}</h3>
                    <p className="text-sm text-gray-500">{project.clientName}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColors[project.status]}`}>
                    {statusLabels[project.status]}
                  </span>
                </div>
                {project.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{project.description}</p>
                )}
                <div className="flex justify-between text-sm border-t border-gray-100 pt-3 mt-3">
                  <div>
                    <span className="text-gray-500">Uren:</span>
                    <span className="font-medium ml-1">{stats.hours}u</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Omzet:</span>
                    <span className="font-medium ml-1 text-green-600">{formatCurrency(stats.revenue)}</span>
                  </div>
                </div>
                {project.budget && (
                  <div className="mt-2">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Budget</span>
                      <span>{formatCurrency(stats.revenue)} / {formatCurrency(project.budget)}</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className={`h-2 rounded-full ${stats.revenue > project.budget ? 'bg-red-500' : 'bg-blue-500'}`}
                        style={{ width: `${Math.min((stats.revenue / project.budget) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
                <div className="flex justify-end mt-3" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => handleDelete(project.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            )
          })
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingProject ? 'Project bewerken' : 'Nieuw project'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Projectnaam *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="bijv. Website redesign"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Klant *
            </label>
            <select
              required
              value={formData.clientId}
              onChange={e => setFormData({ ...formData, clientId: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Selecteer klant...</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Omschrijving
            </label>
            <textarea
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as typeof formData.status })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="active">Actief</option>
                <option value="on-hold">On hold</option>
                <option value="completed">Afgerond</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Budget (€)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.budget}
                onChange={e => setFormData({ ...formData, budget: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Startdatum
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Einddatum
              </label>
              <input
                type="date"
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingProject ? 'Opslaan' : 'Toevoegen'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
            >
              Annuleren
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
