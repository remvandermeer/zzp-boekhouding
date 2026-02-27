'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, Paperclip, Eye, RefreshCw } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { Expense, CATEGORIES, VAT_RATES } from '@/lib/types'
import { useExpenses, useDocuments } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function UitgavenPage() {
  const { data: expenses, loading, save, remove } = useExpenses()
  const { save: saveDocument } = useDocuments()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)

  const [formData, setFormData] = useState({
    description: '',
    category: 'overig' as string,
    amount: '',
    vatRate: 21,
    date: format(new Date(), 'yyyy-MM-dd'),
    receipt: '' as string,
    receiptName: '' as string,
    currency: 'EUR' as 'EUR' | 'USD',
  })

  const [exchangeRate, setExchangeRate] = useState<number | null>(null)
  const [loadingRate, setLoadingRate] = useState(false)
  const [convertedAmount, setConvertedAmount] = useState<number | null>(null)

  // Fetch USD to EUR exchange rate
  const fetchExchangeRate = async () => {
    setLoadingRate(true)
    try {
      const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD')
      const data = await res.json()
      setExchangeRate(data.rates.EUR)
    } catch (error) {
      console.error('Error fetching exchange rate:', error)
      setExchangeRate(0.92) // Fallback rate
    }
    setLoadingRate(false)
  }

  useEffect(() => {
    fetchExchangeRate()
  }, [])

  // Update converted amount when USD amount changes
  useEffect(() => {
    if (formData.currency === 'USD' && formData.amount && exchangeRate) {
      const usdAmount = parseFloat(formData.amount)
      if (!isNaN(usdAmount)) {
        setConvertedAmount(usdAmount * exchangeRate)
      }
    } else {
      setConvertedAmount(null)
    }
  }, [formData.amount, formData.currency, exchangeRate])

  const resetForm = () => {
    setFormData({
      description: '',
      category: 'overig',
      amount: '',
      vatRate: 21,
      date: format(new Date(), 'yyyy-MM-dd'),
      receipt: '',
      receiptName: '',
      currency: 'EUR',
    })
    setEditingExpense(null)
    setConvertedAmount(null)
  }

  const openModal = (expense?: Expense) => {
    if (expense) {
      setEditingExpense(expense)
      setFormData({
        description: expense.description,
        category: expense.category,
        amount: expense.amount.toString(),
        vatRate: expense.vatRate,
        date: expense.date,
        receipt: expense.receipt || '',
        receiptName: expense.receiptName || '',
        currency: 'EUR',
      })
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    let amount = parseFloat(formData.amount)
    
    // Convert USD to EUR if needed
    const originalCurrency = formData.currency
    const originalAmount = amount
    if (formData.currency === 'USD' && exchangeRate) {
      amount = amount * exchangeRate
    }
    
    const vatAmount = amount * (formData.vatRate / 100)
    const total = amount + vatAmount

    const expense: Expense = {
      id: editingExpense?.id || uuidv4(),
      description: originalCurrency === 'USD' 
        ? `${formData.description} ($${originalAmount.toFixed(2)} @ €${exchangeRate?.toFixed(4)})`
        : formData.description,
      category: formData.category,
      amount,
      vatRate: formData.vatRate,
      vatAmount,
      total,
      date: formData.date,
      receipt: formData.receipt || undefined,
      receiptName: formData.receiptName || undefined,
    }

    await save(expense)
    
    // Save receipt as document if uploaded
    if (formData.receipt && formData.receiptName) {
      const expenseDate = new Date(formData.date)
      await saveDocument({
        id: uuidv4(),
        name: formData.receiptName,
        type: 'bon',
        fileData: formData.receipt,
        fileType: formData.receipt.split(';')[0].split(':')[1] || 'application/octet-stream',
        date: formData.date,
        year: expenseDate.getFullYear(),
        month: expenseDate.getMonth() + 1,
        linkedExpenseId: expense.id,
        description: formData.description,
      })
    }
    
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je deze uitgave wilt verwijderen?')) {
      await remove(id)
    }
  }

  const sortedExpenses = [...expenses].sort((a, b) => 
    new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  const getCategoryLabel = (value: string) => {
    return CATEGORIES.find(c => c.value === value)?.label || value
  }

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Uitgaven</h1>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuwe uitgave
        </Button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left p-4 font-medium text-gray-600">Omschrijving</th>
              <th className="text-left p-4 font-medium text-gray-600">Categorie</th>
              <th className="text-left p-4 font-medium text-gray-600">Datum</th>
              <th className="text-right p-4 font-medium text-gray-600">Bedrag</th>
              <th className="text-right p-4 font-medium text-gray-600">BTW</th>
              <th className="text-right p-4 font-medium text-gray-600">Totaal</th>
              <th className="text-center p-4 font-medium text-gray-600">Bon</th>
              <th className="text-right p-4 font-medium text-gray-600">Acties</th>
            </tr>
          </thead>
          <tbody>
            {sortedExpenses.length === 0 ? (
              <tr>
                <td colSpan={8} className="p-8 text-center text-gray-500">
                  Nog geen uitgaven. Klik op &quot;Nieuwe uitgave&quot; om te beginnen.
                </td>
              </tr>
            ) : (
              sortedExpenses.map(expense => (
                <tr 
                  key={expense.id} 
                  className="border-b border-gray-50 hover:bg-gray-50 cursor-pointer"
                  onClick={() => openModal(expense)}
                >
                  <td className="p-4">{expense.description}</td>
                  <td className="p-4">
                    <span className="px-2 py-1 bg-gray-100 rounded text-sm">
                      {getCategoryLabel(expense.category)}
                    </span>
                  </td>
                  <td className="p-4 text-gray-600">
                    {format(new Date(expense.date), 'd MMM yyyy', { locale: nl })}
                  </td>
                  <td className="p-4 text-right">{formatCurrency(expense.amount)}</td>
                  <td className="p-4 text-right text-gray-600">
                    {formatCurrency(expense.vatAmount)} ({expense.vatRate}%)
                  </td>
                  <td className="p-4 text-right font-medium text-red-600">
                    -{formatCurrency(expense.total)}
                  </td>
                  <td className="p-4 text-center" onClick={e => e.stopPropagation()}>
                    {expense.receipt ? (
                      <button
                        onClick={() => window.open(expense.receipt, '_blank')}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                        title="Bekijk bon"
                      >
                        <Eye size={18} />
                      </button>
                    ) : (
                      <span className="text-gray-300">-</span>
                    )}
                  </td>
                  <td className="p-4 text-right" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => handleDelete(expense.id)}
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
        title={editingExpense ? 'Uitgave bewerken' : 'Nieuwe uitgave'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Omschrijving
            </label>
            <input
              type="text"
              required
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Categorie
            </label>
            <select
              value={formData.category}
              onChange={e => setFormData({ ...formData, category: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              {CATEGORIES.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Valuta
              </label>
              <div className="flex items-center gap-2">
                <select
                  value={formData.currency}
                  onChange={e => setFormData({ ...formData, currency: e.target.value as 'EUR' | 'USD' })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="EUR">€ EUR</option>
                  <option value="USD">$ USD</option>
                </select>
              </div>
              {formData.currency === 'USD' && exchangeRate && (
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                  Koers: €{exchangeRate.toFixed(4)}
                  <button 
                    type="button" 
                    onClick={fetchExchangeRate}
                    className="text-blue-500 hover:text-blue-700"
                    disabled={loadingRate}
                  >
                    <RefreshCw size={12} className={loadingRate ? 'animate-spin' : ''} />
                  </button>
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bedrag (excl. BTW)
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={formData.amount}
                onChange={e => setFormData({ ...formData, amount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder={formData.currency === 'USD' ? '$ 0.00' : '€ 0.00'}
              />
              {formData.currency === 'USD' && convertedAmount !== null && (
                <p className="text-xs text-green-600 mt-1">
                  = €{convertedAmount.toFixed(2)}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                BTW tarief
              </label>
              <select
                value={formData.vatRate}
                onChange={e => setFormData({ ...formData, vatRate: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                {VAT_RATES.map(rate => (
                  <option key={rate} value={rate}>{rate}%</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Datum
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
              Bon / Factuur uploaden
            </label>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                <Paperclip size={18} />
                <span>{formData.receiptName || 'Kies bestand...'}</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      const reader = new FileReader()
                      reader.onloadend = () => {
                        setFormData({
                          ...formData,
                          receipt: reader.result as string,
                          receiptName: file.name,
                        })
                      }
                      reader.readAsDataURL(file)
                    }
                  }}
                  className="hidden"
                />
              </label>
              {formData.receipt && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, receipt: '', receiptName: '' })}
                  className="text-red-600 hover:bg-red-50 p-2 rounded"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <Button type="submit" className="flex-1">
              {editingExpense ? 'Opslaan' : 'Toevoegen'}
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
