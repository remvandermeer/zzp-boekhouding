'use client'

import { useState } from 'react'
import { Plus, Trash2, Euro, ArrowDownLeft, RefreshCw } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { TaxAssessment } from '@/lib/types'
import { useTaxAssessments } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

const CATEGORY_LABELS = {
  'inkomstenbelasting': 'Inkomstenbelasting',
  'zvw': 'Bijdrage Zvw',
  'premie_vv': 'Premie Volksverzekeringen',
}

const CATEGORY_COLORS = {
  'inkomstenbelasting': 'bg-blue-100 text-blue-700',
  'zvw': 'bg-teal-100 text-teal-700',
  'premie_vv': 'bg-indigo-100 text-indigo-700',
}

export default function BelastingPage() {
  const { data: assessments, loading, save, remove } = useTaxAssessments()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [editingAssessment, setEditingAssessment] = useState<TaxAssessment | null>(null)
  const [paymentAmount, setPaymentAmount] = useState('')

  const [activeTab, setActiveTab] = useState<'all' | 'inkomstenbelasting' | 'zvw' | 'premie_vv'>('all')

  const [formData, setFormData] = useState({
    year: new Date().getFullYear(),
    type: 'voorlopig' as 'voorlopig' | 'definitief',
    category: 'inkomstenbelasting' as 'inkomstenbelasting' | 'zvw' | 'premie_vv',
    isRefund: false,
    isRecalculation: false,
    assessmentNumber: '',
    dateIssued: format(new Date(), 'yyyy-MM-dd'),
    totalAmount: '',
    incomeTax: '',
    socialPremiums: '',
    healthInsuranceContribution: '',
    taxCredits: '',
    estimatedProfit: '',
    dueDate: '',
    notes: '',
  })

  const resetForm = () => {
    setFormData({
      year: new Date().getFullYear(),
      type: 'voorlopig',
      category: 'inkomstenbelasting',
      isRefund: false,
      isRecalculation: false,
      assessmentNumber: '',
      dateIssued: format(new Date(), 'yyyy-MM-dd'),
      totalAmount: '',
      incomeTax: '',
      socialPremiums: '',
      healthInsuranceContribution: '',
      taxCredits: '',
      estimatedProfit: '',
      dueDate: '',
      notes: '',
    })
    setEditingAssessment(null)
  }

  const openModal = (assessment?: TaxAssessment) => {
    if (assessment) {
      setEditingAssessment(assessment)
      setFormData({
        year: assessment.year,
        type: assessment.type,
        category: assessment.category || 'inkomstenbelasting',
        isRefund: assessment.isRefund || false,
        isRecalculation: assessment.isRecalculation || false,
        assessmentNumber: assessment.assessmentNumber,
        dateIssued: assessment.dateIssued,
        totalAmount: assessment.totalAmount.toString(),
        incomeTax: assessment.incomeTax.toString(),
        socialPremiums: assessment.socialPremiums.toString(),
        healthInsuranceContribution: (assessment.healthInsuranceContribution || 0).toString(),
        taxCredits: assessment.taxCredits.toString(),
        estimatedProfit: assessment.estimatedProfit.toString(),
        dueDate: assessment.dueDate,
        notes: assessment.notes || '',
      })
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const assessment: TaxAssessment = {
      id: editingAssessment?.id || uuidv4(),
      year: formData.year,
      type: formData.type,
      category: formData.category,
      isRefund: formData.isRefund,
      isRecalculation: formData.isRecalculation,
      assessmentNumber: formData.assessmentNumber,
      dateIssued: formData.dateIssued,
      totalAmount: parseFloat(formData.totalAmount) || 0,
      incomeTax: parseFloat(formData.incomeTax) || 0,
      socialPremiums: parseFloat(formData.socialPremiums) || 0,
      healthInsuranceContribution: parseFloat(formData.healthInsuranceContribution) || 0,
      taxCredits: parseFloat(formData.taxCredits) || 0,
      estimatedProfit: parseFloat(formData.estimatedProfit) || 0,
      dueDate: formData.dueDate,
      paidAmount: editingAssessment?.paidAmount || 0,
      status: formData.isRefund ? 'paid' : (editingAssessment?.status || 'open'),
      notes: formData.notes,
    }

    await save(assessment)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze aanslag wilt verwijderen?')) {
      await remove(id)
    }
  }

  const openPaymentModal = (assessment: TaxAssessment) => {
    setEditingAssessment(assessment)
    setPaymentAmount('')
    setIsPaymentModalOpen(true)
  }

  const handlePayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAssessment) return

    const amount = parseFloat(paymentAmount) || 0
    const newPaidAmount = editingAssessment.paidAmount + amount
    const remaining = editingAssessment.totalAmount - newPaidAmount

    const updated: TaxAssessment = {
      ...editingAssessment,
      paidAmount: newPaidAmount,
      status: remaining <= 0 ? 'paid' : newPaidAmount > 0 ? 'partial' : 'open',
    }

    await save(updated)
    setIsPaymentModalOpen(false)
    setEditingAssessment(null)
  }

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  const statusColors = {
    'open': 'bg-red-100 text-red-700',
    'partial': 'bg-yellow-100 text-yellow-700',
    'paid': 'bg-green-100 text-green-700',
  }

  const statusLabels = {
    'open': 'Open',
    'partial': 'Deels betaald',
    'paid': 'Betaald',
  }

  const filteredAssessments = activeTab === 'all' 
    ? assessments 
    : assessments.filter(a => (a.category || 'inkomstenbelasting') === activeTab)

  const sortedAssessments = [...filteredAssessments].sort((a, b) => b.year - a.year)

  const totalOpen = assessments
    .filter(a => a.status !== 'paid' && !a.isRefund)
    .reduce((sum, a) => sum + (a.totalAmount - a.paidAmount), 0)

  const totalRefunds = assessments
    .filter(a => a.isRefund)
    .reduce((sum, a) => sum + a.totalAmount, 0)

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Belastingaanslagen</h1>
          <p className="text-gray-500 text-sm mt-1">Inkomstenbelasting & Premie volksverzekeringen</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuwe aanslag
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {totalOpen > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <p className="text-red-800 font-medium">Te betalen</p>
            <p className="text-2xl font-bold text-red-700">{formatCurrency(totalOpen)}</p>
            <p className="text-red-600 text-xs mt-1">Openstaande aanslagen</p>
          </div>
        )}
        {totalRefunds > 0 && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-green-800 font-medium">Teruggaven</p>
            <p className="text-2xl font-bold text-green-700">{formatCurrency(totalRefunds)}</p>
            <p className="text-green-600 text-xs mt-1">Ontvangen teruggaven</p>
          </div>
        )}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
          <p className="text-gray-800 font-medium">Totaal aanslagen</p>
          <p className="text-2xl font-bold text-gray-700">{assessments.length}</p>
          <p className="text-gray-600 text-xs mt-1">Alle jaren</p>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto">
        {[
          { key: 'all', label: 'Alles' },
          { key: 'inkomstenbelasting', label: 'Inkomstenbelasting' },
          { key: 'zvw', label: 'Bijdrage Zvw' },
          { key: 'premie_vv', label: 'Premie VV' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as typeof activeTab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Jaar</th>
              <th className="text-left p-4 font-medium text-gray-600">Soort</th>
              <th className="text-left p-4 font-medium text-gray-600">Type</th>
              <th className="text-left p-4 font-medium text-gray-600">Nummer</th>
              <th className="text-right p-4 font-medium text-gray-600">Bedrag</th>
              <th className="text-right p-4 font-medium text-gray-600">Betaald</th>
              <th className="text-center p-4 font-medium text-gray-600">Status</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {sortedAssessments.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-gray-500">
                  Nog geen belastingaanslagen. Klik op &quot;Nieuwe aanslag&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              sortedAssessments.map(assessment => {
                const category = assessment.category || 'inkomstenbelasting'
                return (
                  <tr 
                    key={assessment.id} 
                    className={`border-b border-gray-50 hover:bg-gray-50 cursor-pointer ${assessment.isRefund ? 'bg-green-50/50' : ''}`}
                    onClick={() => openModal(assessment)}
                  >
                    <td className="p-4 font-semibold">
                      <div className="flex items-center gap-2">
                        {assessment.year}
                        {assessment.isRefund && (
                          <span title="Teruggaaf"><ArrowDownLeft size={14} className="text-green-600" /></span>
                        )}
                        {assessment.isRecalculation && (
                          <span title="Herberekening"><RefreshCw size={14} className="text-orange-500" /></span>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${CATEGORY_COLORS[category]}`}>
                        {CATEGORY_LABELS[category]}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        assessment.type === 'voorlopig' ? 'bg-gray-100 text-gray-700' : 'bg-purple-100 text-purple-700'
                      }`}>
                        {assessment.type === 'voorlopig' ? 'Voorlopig' : 'Definitief'}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-xs text-gray-600">{assessment.assessmentNumber}</td>
                    <td className={`p-4 text-right font-medium ${assessment.isRefund ? 'text-green-600' : ''}`}>
                      {assessment.isRefund ? '+' : ''}{formatCurrency(assessment.totalAmount)}
                    </td>
                    <td className="p-4 text-right text-green-600">{formatCurrency(assessment.paidAmount)}</td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[assessment.status]}`}>
                        {assessment.isRefund ? 'Ontvangen' : statusLabels[assessment.status]}
                      </span>
                    </td>
                    <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                      {assessment.status !== 'paid' && !assessment.isRefund && (
                        <button
                          onClick={() => openPaymentModal(assessment)}
                          className="p-2 text-green-600 hover:bg-green-50 rounded"
                          title="Betaling registreren"
                        >
                          <Euro size={18} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(assessment.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingAssessment ? 'Aanslag bewerken' : 'Nieuwe aanslag'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Soort belasting */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Soort belasting</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'inkomstenbelasting', label: 'Inkomstenbelasting' },
                { key: 'zvw', label: 'Bijdrage Zvw' },
                { key: 'premie_vv', label: 'Premie VV' },
              ].map(cat => (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setFormData({ ...formData, category: cat.key as typeof formData.category })}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    formData.category === cat.key
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Type en opties */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Jaar</label>
              <input
                type="number"
                required
                value={formData.year}
                onChange={e => setFormData({ ...formData, year: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as 'voorlopig' | 'definitief' })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="voorlopig">Voorlopige aanslag</option>
                <option value="definitief">Definitieve aanslag</option>
              </select>
            </div>
          </div>

          {/* Checkboxes voor teruggaaf en herberekening */}
          <div className="flex gap-4">
            <label className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer ${formData.isRefund ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
              <input
                type="checkbox"
                checked={formData.isRefund}
                onChange={e => setFormData({ ...formData, isRefund: e.target.checked })}
                className="w-4 h-4"
              />
              <ArrowDownLeft size={16} />
              Teruggaaf
            </label>
            <label className={`flex items-center gap-2 px-4 py-2 rounded-lg cursor-pointer ${formData.isRecalculation ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-600'}`}>
              <input
                type="checkbox"
                checked={formData.isRecalculation}
                onChange={e => setFormData({ ...formData, isRecalculation: e.target.checked })}
                className="w-4 h-4"
              />
              <RefreshCw size={16} />
              Herberekening
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Aanslagnummer</label>
            <input
              type="text"
              value={formData.assessmentNumber}
              onChange={e => setFormData({ ...formData, assessmentNumber: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="bijv. 1898.63.225.H.50.01"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Dagtekening</label>
              <input
                type="date"
                value={formData.dateIssued}
                onChange={e => setFormData({ ...formData, dateIssued: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Uiterste betaaldatum</label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="border-t border-gray-200 pt-4">
            <h3 className="font-medium mb-3">Bedragen (optioneel, voor specificatie)</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Geschatte winst</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.estimatedProfit}
                  onChange={e => setFormData({ ...formData, estimatedProfit: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Inkomstenbelasting</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.incomeTax}
                  onChange={e => setFormData({ ...formData, incomeTax: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Premie volksverzekeringen</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.socialPremiums}
                  onChange={e => setFormData({ ...formData, socialPremiums: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Bijdrage Zvw</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.healthInsuranceContribution}
                  onChange={e => setFormData({ ...formData, healthInsuranceContribution: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Heffingskortingen</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.taxCredits}
                  onChange={e => setFormData({ ...formData, taxCredits: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Te betalen bedrag</label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.totalAmount}
              onChange={e => setFormData({ ...formData, totalAmount: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg font-semibold"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notities</label>
            <textarea
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              rows={2}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingAssessment ? 'Opslaan' : 'Toevoegen'}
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

      <Modal
        isOpen={isPaymentModalOpen}
        onClose={() => { setIsPaymentModalOpen(false); setEditingAssessment(null); }}
        title="Betaling registreren"
      >
        <form onSubmit={handlePayment} className="space-y-4">
          {editingAssessment && (
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <div className="flex justify-between mb-2">
                <span className="text-gray-600">Te betalen:</span>
                <span className="font-medium">{formatCurrency(editingAssessment.totalAmount)}</span>
              </div>
              <div className="flex justify-between mb-2">
                <span className="text-gray-600">Reeds betaald:</span>
                <span className="text-green-600">{formatCurrency(editingAssessment.paidAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-gray-200 pt-2">
                <span className="font-medium">Nog te betalen:</span>
                <span className="font-bold text-red-600">
                  {formatCurrency(editingAssessment.totalAmount - editingAssessment.paidAmount)}
                </span>
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Betaald bedrag</label>
            <input
              type="number"
              step="0.01"
              required
              value={paymentAmount}
              onChange={e => setPaymentAmount(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg"
              placeholder="0,00"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              Betaling registreren
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setIsPaymentModalOpen(false); setEditingAssessment(null); }}
            >
              Annuleren
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
