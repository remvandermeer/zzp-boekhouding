'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { TimeEntry } from '@/lib/types'
import { useTimeEntries, useClients } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function UrenPage() {
  const { data: entries, loading, save, remove } = useTimeEntries()
  const { data: clients } = useClients()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null)

  const [formData, setFormData] = useState({
    clientId: '',
    projectName: '',
    description: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    hours: '',
    hourlyRate: '75',
  })

  const resetForm = () => {
    setFormData({
      clientId: '',
      projectName: '',
      description: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      hours: '',
      hourlyRate: '75',
    })
    setEditingEntry(null)
  }

  const openModal = (entry?: TimeEntry) => {
    if (entry) {
      setEditingEntry(entry)
      setFormData({
        clientId: entry.clientId,
        projectName: entry.projectName,
        description: entry.description,
        date: entry.date,
        hours: entry.hours.toString(),
        hourlyRate: entry.hourlyRate.toString(),
      })
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const hours = parseFloat(formData.hours)
    const hourlyRate = parseFloat(formData.hourlyRate)
    const client = clients.find(c => c.id === formData.clientId)

    const entry: TimeEntry = {
      id: editingEntry?.id || uuidv4(),
      clientId: formData.clientId,
      clientName: client?.name || 'Onbekend',
      projectName: formData.projectName,
      description: formData.description,
      date: formData.date,
      hours,
      hourlyRate,
      total: hours * hourlyRate,
      invoiced: editingEntry?.invoiced || false,
      invoiceId: editingEntry?.invoiceId,
    }

    await save(entry)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze uren wilt verwijderen?')) {
      await remove(id)
    }
  }

  const sortedEntries = [...entries].sort((a, b) =>
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  const totalHours = entries.reduce((sum, e) => sum + e.hours, 0)
  const totalAmount = entries.reduce((sum, e) => sum + e.total, 0)
  const uninvoicedAmount = entries.filter(e => !e.invoiced).reduce((sum, e) => sum + e.total, 0)

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Urenregistratie</h1>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Uren toevoegen
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500">Totaal uren</p>
          <p className="text-2xl font-bold text-blue-600">{totalHours.toFixed(1)} uur</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500">Totale waarde</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalAmount)}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500">Nog te factureren</p>
          <p className="text-2xl font-bold text-orange-600">{formatCurrency(uninvoicedAmount)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Datum</th>
              <th className="text-left p-4 font-medium text-gray-600">Klant</th>
              <th className="text-left p-4 font-medium text-gray-600">Project</th>
              <th className="text-left p-4 font-medium text-gray-600">Omschrijving</th>
              <th className="text-right p-4 font-medium text-gray-600">Uren</th>
              <th className="text-right p-4 font-medium text-gray-600">Tarief</th>
              <th className="text-right p-4 font-medium text-gray-600">Totaal</th>
              <th className="text-center p-4 font-medium text-gray-600">Status</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {sortedEntries.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-gray-500">
                  Nog geen uren geregistreerd. Klik op &quot;Uren toevoegen&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              sortedEntries.map(entry => (
                <tr
                  key={entry.id}
                  className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer"
                  onClick={() => openModal(entry)}
                >
                  <td className="p-4 text-gray-600">
                    {format(new Date(entry.date), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4 font-medium">{entry.clientName}</td>
                  <td className="p-4">{entry.projectName}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{entry.description}</td>
                  <td className="p-4 text-right">{entry.hours}u</td>
                  <td className="p-4 text-right text-gray-600">{formatCurrency(entry.hourlyRate)}/u</td>
                  <td className="p-4 text-right font-medium">{formatCurrency(entry.total)}</td>
                  <td className="p-4 text-center">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      entry.invoiced
                        ? 'bg-green-100 text-green-700'
                        : 'bg-yellow-100 text-yellow-700'
                    }`}>
                      {entry.invoiced ? 'Gefactureerd' : 'Open'}
                    </span>
                  </td>
                  <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => handleDelete(entry.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingEntry ? 'Uren bewerken' : 'Uren toevoegen'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
            {clients.length === 0 && (
              <p className="text-sm text-orange-600 mt-1">
                Voeg eerst een klant toe via het Klanten menu.
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project / Opdracht
            </label>
            <input
              type="text"
              value={formData.projectName}
              onChange={e => setFormData({ ...formData, projectName: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="bijv. Website ontwikkeling"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Omschrijving
            </label>
            <input
              type="text"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Wat heb je gedaan?"
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Datum *
              </label>
              <input
                type="date"
                required
                value={formData.date}
                onChange={e => setFormData({ ...formData, date: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Uren *
              </label>
              <input
                type="number"
                required
                step="0.25"
                min="0"
                value={formData.hours}
                onChange={e => setFormData({ ...formData, hours: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="8"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Uurtarief (€)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.hourlyRate}
                onChange={e => setFormData({ ...formData, hourlyRate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingEntry ? 'Opslaan' : 'Toevoegen'}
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
