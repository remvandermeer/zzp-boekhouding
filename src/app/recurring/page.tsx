'use client'

import { useState } from 'react'
import { Plus, Trash2, Play, Pause } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format, addDays, addWeeks, addMonths, addYears } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { RecurringInvoice, InvoiceLine, VAT_RATES } from '@/lib/types'
import { useRecurringInvoices, useClients, useInvoices, useSettings } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function RecurringPage() {
  const { data: recurring, loading, save: saveRecurring, remove: deleteRecurring } = useRecurringInvoices()
  const { data: clients } = useClients()
  const { data: invoices, save: saveInvoice } = useInvoices()
  const { settings } = useSettings()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRecurring, setEditingRecurring] = useState<RecurringInvoice | null>(null)

  const [formData, setFormData] = useState({
    clientId: '',
    subject: '',
    frequency: 'monthly' as 'weekly' | 'monthly' | 'quarterly' | 'yearly',
    nextDate: format(new Date(), 'yyyy-MM-dd'),
  })

  const [lines, setLines] = useState<InvoiceLine[]>([
    { description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }
  ])

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  const resetForm = () => {
    setFormData({
      clientId: '',
      subject: '',
      frequency: 'monthly',
      nextDate: format(new Date(), 'yyyy-MM-dd'),
    })
    setLines([{ description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
    setEditingRecurring(null)
  }

  const openModal = (rec?: RecurringInvoice) => {
    if (rec) {
      setEditingRecurring(rec)
      setFormData({
        clientId: rec.clientId,
        subject: rec.subject,
        frequency: rec.frequency,
        nextDate: rec.nextDate,
      })
      setLines(rec.lines.length > 0 ? rec.lines : [{ description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const updateLine = (index: number, field: keyof InvoiceLine, value: string | number) => {
    const newLines = [...lines]
    newLines[index] = { ...newLines[index], [field]: value }
    newLines[index].total = newLines[index].quantity * newLines[index].unitPrice
    setLines(newLines)
  }

  const addLine = () => {
    setLines([...lines, { description: '', quantity: 1, unitPrice: 0, vatRate: 21, total: 0 }])
  }

  const removeLine = (index: number) => {
    if (lines.length > 1) {
      setLines(lines.filter((_, i) => i !== index))
    }
  }

  const calculateTotals = () => {
    const amount = lines.reduce((sum, line) => sum + line.total, 0)
    const vatAmount = lines.reduce((sum, line) => sum + (line.total * line.vatRate / 100), 0)
    return { amount, vatAmount, total: amount + vatAmount }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const client = clients.find(c => c.id === formData.clientId)
    const totals = calculateTotals()

    const rec: RecurringInvoice = {
      id: editingRecurring?.id || uuidv4(),
      clientId: formData.clientId,
      client: client?.name || '',
      subject: formData.subject,
      lines: lines.filter(l => l.description),
      amount: totals.amount,
      vatAmount: totals.vatAmount,
      total: totals.total,
      frequency: formData.frequency,
      nextDate: formData.nextDate,
      active: editingRecurring?.active ?? true,
    }

    await saveRecurring(rec)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze terugkerende factuur wilt verwijderen?')) {
      await deleteRecurring(id)
    }
  }

  const toggleActive = async (rec: RecurringInvoice) => {
    const updated = { ...rec, active: !rec.active }
    await saveRecurring(updated)
  }

  const generateInvoice = async (rec: RecurringInvoice) => {
    const client = clients.find(c => c.id === rec.clientId)
    
    const clientCode = client?.name?.substring(0, 3).toUpperCase() || 'XXX'
    const year = new Date().getFullYear().toString().slice(-2)
    const invoiceCount = invoices.filter(i => i.date.startsWith(new Date().getFullYear().toString())).length + 1

    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + (settings?.paymentTermDays || 14))

    const invoice = {
      id: uuidv4(),
      number: `${String(invoiceCount).padStart(2, '0')}-${year} ${clientCode}`,
      clientId: rec.clientId,
      client: rec.client,
      subject: rec.subject,
      description: rec.lines.map(l => l.description).join(', '),
      amount: rec.amount,
      vatRate: rec.lines[0]?.vatRate || 21,
      vatAmount: rec.vatAmount,
      total: rec.total,
      date: format(new Date(), 'yyyy-MM-dd'),
      dueDate: format(dueDate, 'yyyy-MM-dd'),
      paid: false,
      lines: rec.lines,
    }

    await saveInvoice(invoice)

    // Update next date
    let nextDate = new Date(rec.nextDate)
    switch (rec.frequency) {
      case 'weekly': nextDate = addWeeks(nextDate, 1); break
      case 'monthly': nextDate = addMonths(nextDate, 1); break
      case 'quarterly': nextDate = addMonths(nextDate, 3); break
      case 'yearly': nextDate = addYears(nextDate, 1); break
    }
    
    const updatedRec = { ...rec, nextDate: format(nextDate, 'yyyy-MM-dd') }
    await saveRecurring(updatedRec)

    alert(`Factuur ${invoice.number} aangemaakt!`)
  }

  const frequencyLabels = {
    'weekly': 'Wekelijks',
    'monthly': 'Maandelijks',
    'quarterly': 'Per kwartaal',
    'yearly': 'Jaarlijks',
  }

  const totals = calculateTotals()

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Terugkerende Facturen</h1>
          <p className="text-gray-500 text-sm mt-1">Automatisch facturen genereren</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuwe terugkerende factuur
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Klant</th>
              <th className="text-left p-4 font-medium text-gray-600">Betreft</th>
              <th className="text-left p-4 font-medium text-gray-600">Frequentie</th>
              <th className="text-left p-4 font-medium text-gray-600">Volgende datum</th>
              <th className="text-right p-4 font-medium text-gray-600">Bedrag</th>
              <th className="text-center p-4 font-medium text-gray-600">Status</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {recurring.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500">
                  Nog geen terugkerende facturen. Klik op &quot;Nieuwe terugkerende factuur&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              recurring.map(rec => (
                <tr 
                  key={rec.id} 
                  className={`border-b border-gray-50 hover:bg-gray-50 cursor-pointer ${!rec.active ? 'opacity-50' : ''}`}
                  onClick={() => openModal(rec)}
                >
                  <td className="p-4 font-medium">{rec.client}</td>
                  <td className="p-4 text-gray-600">{rec.subject}</td>
                  <td className="p-4">{frequencyLabels[rec.frequency]}</td>
                  <td className="p-4">
                    {format(new Date(rec.nextDate), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4 text-right font-medium">{formatCurrency(rec.total)}</td>
                  <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => toggleActive(rec)}
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        rec.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {rec.active ? 'Actief' : 'Gepauzeerd'}
                    </button>
                  </td>
                  <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => generateInvoice(rec)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                      title="Nu genereren"
                    >
                      <Play size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(rec.id)}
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
        title={editingRecurring ? 'Terugkerende factuur bewerken' : 'Nieuwe terugkerende factuur'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Klant *</label>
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
              <label className="block text-sm font-medium text-gray-700 mb-1">Frequentie</label>
              <select
                value={formData.frequency}
                onChange={e => setFormData({ ...formData, frequency: e.target.value as typeof formData.frequency })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="weekly">Wekelijks</option>
                <option value="monthly">Maandelijks</option>
                <option value="quarterly">Per kwartaal</option>
                <option value="yearly">Jaarlijks</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Betreft</label>
              <input
                type="text"
                required
                value={formData.subject}
                onChange={e => setFormData({ ...formData, subject: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="bijv. Maandelijks onderhoud"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Eerste/volgende datum</label>
              <input
                type="date"
                required
                value={formData.nextDate}
                onChange={e => setFormData({ ...formData, nextDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Regels</label>
            <div className="space-y-2">
              {lines.map((line, index) => (
                <div key={index} className="flex gap-2 items-start">
                  <input
                    type="text"
                    placeholder="Omschrijving"
                    value={line.description}
                    onChange={e => updateLine(index, 'description', e.target.value)}
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min="1"
                    value={line.quantity}
                    onChange={e => updateLine(index, 'quantity', parseFloat(e.target.value) || 0)}
                    className="w-16 border border-gray-300 rounded-lg px-2 py-2 text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    value={line.unitPrice || ''}
                    onChange={e => updateLine(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                    className="w-24 border border-gray-300 rounded-lg px-2 py-2 text-sm"
                    placeholder="Prijs"
                  />
                  <select
                    value={line.vatRate}
                    onChange={e => updateLine(index, 'vatRate', parseInt(e.target.value))}
                    className="w-20 border border-gray-300 rounded-lg px-2 py-2 text-sm"
                  >
                    {VAT_RATES.map(rate => (
                      <option key={rate} value={rate}>{rate}%</option>
                    ))}
                  </select>
                  {lines.length > 1 && (
                    <button type="button" onClick={() => removeLine(index)} className="p-2 text-red-600">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={addLine} className="mt-2 text-sm text-blue-600 font-medium">
              + Regel toevoegen
            </button>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex justify-between font-bold">
              <span>Totaal per factuur</span>
              <span>{formatCurrency(totals.total)}</span>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingRecurring ? 'Opslaan' : 'Toevoegen'}
            </Button>
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); resetForm(); }}>
              Annuleren
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
