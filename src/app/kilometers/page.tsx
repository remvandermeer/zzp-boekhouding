'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { MileageEntry } from '@/lib/types'
import { useMileageEntries, useClients } from '@/hooks/useSupabase'

const DEFAULT_RATE = 0.23 // €0,23 per km (2024 tarief)

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function KilometersPage() {
  const { data: entries, loading, save, remove } = useMileageEntries()
  const { data: clients } = useClients()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<MileageEntry | null>(null)
  const [filterYear, setFilterYear] = useState(new Date().getFullYear())

  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    clientId: '',
    clientName: '',
    destination: '',
    purpose: '',
    kilometers: '',
    ratePerKm: DEFAULT_RATE.toString(),
  })

  const resetForm = () => {
    setFormData({
      date: format(new Date(), 'yyyy-MM-dd'),
      clientId: '',
      clientName: '',
      destination: '',
      purpose: '',
      kilometers: '',
      ratePerKm: DEFAULT_RATE.toString(),
    })
    setEditingEntry(null)
  }

  const openModal = (entry?: MileageEntry) => {
    if (entry) {
      setEditingEntry(entry)
      setFormData({
        date: entry.date,
        clientId: entry.clientId || '',
        clientName: entry.clientName,
        destination: entry.destination,
        purpose: entry.purpose,
        kilometers: entry.kilometers.toString(),
        ratePerKm: entry.ratePerKm.toString(),
      })
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const km = parseFloat(formData.kilometers) || 0
    const rate = parseFloat(formData.ratePerKm) || DEFAULT_RATE

    const entry: MileageEntry = {
      id: editingEntry?.id || uuidv4(),
      date: formData.date,
      clientId: formData.clientId || undefined,
      clientName: formData.clientName,
      destination: formData.destination,
      purpose: formData.purpose,
      kilometers: km,
      ratePerKm: rate,
      total: km * rate,
    }

    await save(entry)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze rit wilt verwijderen?')) {
      await remove(id)
    }
  }

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  const filteredEntries = entries.filter(e => 
    new Date(e.date).getFullYear() === filterYear
  )

  const sortedEntries = [...filteredEntries].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  const totalKm = filteredEntries.reduce((sum, e) => sum + e.kilometers, 0)
  const totalAmount = filteredEntries.reduce((sum, e) => sum + e.total, 0)

  const years = Array.from(new Set(entries.map(e => new Date(e.date).getFullYear()))).sort((a, b) => b - a)
  if (!years.includes(new Date().getFullYear())) {
    years.unshift(new Date().getFullYear())
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Kilometerregistratie</h1>
          <p className="text-gray-500 text-sm mt-1">Zakelijke ritten bijhouden (€{DEFAULT_RATE.toFixed(2)}/km)</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuwe rit
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Totaal kilometers</p>
          <p className="text-2xl font-bold">{totalKm.toLocaleString('nl-NL')} km</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Totaal vergoeding</p>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalAmount)}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <p className="text-sm text-gray-500 mb-1">Jaar filter</p>
          <select
            value={filterYear}
            onChange={e => setFilterYear(parseInt(e.target.value))}
            className="text-2xl font-bold bg-transparent border-none p-0 focus:ring-0"
          >
            {years.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Datum</th>
              <th className="text-left p-4 font-medium text-gray-600">Klant/Bestemming</th>
              <th className="text-left p-4 font-medium text-gray-600">Doel</th>
              <th className="text-right p-4 font-medium text-gray-600">Kilometers</th>
              <th className="text-right p-4 font-medium text-gray-600">Vergoeding</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {sortedEntries.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500">
                  Nog geen ritten geregistreerd. Klik op &quot;Nieuwe rit&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              sortedEntries.map(entry => (
                <tr 
                  key={entry.id} 
                  className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer"
                  onClick={() => openModal(entry)}
                >
                  <td className="p-4">
                    {format(new Date(entry.date), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4">
                    <div className="font-medium">{entry.clientName || entry.destination}</div>
                    {entry.clientName && entry.destination && (
                      <div className="text-sm text-gray-500">{entry.destination}</div>
                    )}
                  </td>
                  <td className="p-4 text-gray-600">{entry.purpose}</td>
                  <td className="p-4 text-right font-medium">{entry.kilometers} km</td>
                  <td className="p-4 text-right text-green-600 font-medium">
                    {formatCurrency(entry.total)}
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
        title={editingEntry ? 'Rit bewerken' : 'Nieuwe rit'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Datum</label>
            <input
              type="date"
              required
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Klant (optioneel)</label>
            <select
              value={formData.clientId}
              onChange={e => {
                const client = clients.find(c => c.id === e.target.value)
                setFormData({ 
                  ...formData, 
                  clientId: e.target.value,
                  clientName: client?.name || formData.clientName
                })
              }}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Selecteer klant...</option>
              {clients.map(client => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Bestemming</label>
            <input
              type="text"
              required
              value={formData.destination}
              onChange={e => setFormData({ ...formData, destination: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="bijv. Amsterdam, kantoor klant"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Doel van de rit</label>
            <input
              type="text"
              required
              value={formData.purpose}
              onChange={e => setFormData({ ...formData, purpose: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="bijv. Klantbespreking, opnames, levering"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Kilometers</label>
              <input
                type="number"
                required
                step="0.1"
                min="0"
                value={formData.kilometers}
                onChange={e => setFormData({ ...formData, kilometers: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tarief per km</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.ratePerKm}
                onChange={e => setFormData({ ...formData, ratePerKm: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          {formData.kilometers && (
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex justify-between items-center">
                <span className="text-green-700">Vergoeding</span>
                <span className="text-xl font-bold text-green-700">
                  {formatCurrency((parseFloat(formData.kilometers) || 0) * (parseFloat(formData.ratePerKm) || DEFAULT_RATE))}
                </span>
              </div>
            </div>
          )}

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
