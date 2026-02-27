'use client'

import { useState } from 'react'
import { Plus, Trash2, Car, Calendar, Receipt, CheckCircle, Zap, Calculator } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { format, eachMonthOfInterval, isBefore, isAfter, startOfMonth } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { useLeaseContracts, LeaseContract, useExpenses } from '@/hooks/useSupabase'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function AutoPage() {
  const { data: contracts, loading, save, remove } = useLeaseContracts()
  const { data: expenses, save: saveExpense } = useExpenses()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingContract, setEditingContract] = useState<LeaseContract | null>(null)

  const [formData, setFormData] = useState({
    vehicleBrand: '',
    vehicleModel: '',
    licensePlate: '',
    monthlyAmount: '',
    vatRate: 21,
    startDate: format(new Date(), 'yyyy-MM-dd'),
    endDate: '',
    supplier: '',
    notes: '',
    isElectric: false,
    catalogValue: '',
  })

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  const resetForm = () => {
    setFormData({
      vehicleBrand: '',
      vehicleModel: '',
      licensePlate: '',
      monthlyAmount: '',
      vatRate: 21,
      startDate: format(new Date(), 'yyyy-MM-dd'),
      endDate: '',
      supplier: '',
      notes: '',
      isElectric: false,
      catalogValue: '',
    })
    setEditingContract(null)
  }

  const openModal = (contract?: LeaseContract) => {
    if (contract) {
      setEditingContract(contract)
      setFormData({
        vehicleBrand: contract.vehicleBrand,
        vehicleModel: contract.vehicleModel,
        licensePlate: contract.licensePlate,
        monthlyAmount: contract.monthlyAmount.toString(),
        vatRate: contract.vatRate,
        startDate: contract.startDate,
        endDate: contract.endDate,
        supplier: contract.supplier || '',
        notes: contract.notes || '',
        isElectric: contract.isElectric || false,
        catalogValue: contract.catalogValue?.toString() || '',
      })
    } else {
      resetForm()
    }
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const contract: LeaseContract = {
      id: editingContract?.id || uuidv4(),
      vehicleBrand: formData.vehicleBrand,
      vehicleModel: formData.vehicleModel,
      licensePlate: formData.licensePlate,
      monthlyAmount: parseFloat(formData.monthlyAmount),
      vatRate: formData.vatRate,
      startDate: formData.startDate,
      endDate: formData.endDate,
      supplier: formData.supplier || undefined,
      notes: formData.notes || undefined,
      active: true,
      isElectric: formData.isElectric,
      catalogValue: formData.catalogValue ? parseFloat(formData.catalogValue) : undefined,
    }

    await save(contract)
    setIsModalOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je dit leasecontract wilt verwijderen?')) {
      await remove(id)
    }
  }

  // Generate monthly expenses for a contract
  const generateExpenses = async (contract: LeaseContract) => {
    const start = new Date(contract.startDate)
    const end = new Date(contract.endDate)
    const today = new Date()
    
    // Get all months in the contract period up to today
    const months = eachMonthOfInterval({ start, end }).filter(
      month => !isAfter(month, today)
    )

    // Check which months already have expenses
    const existingExpenses = expenses.filter(e => 
      e.description.includes(contract.licensePlate) &&
      e.category === 'auto'
    )

    const existingMonths = existingExpenses.map(e => 
      format(new Date(e.date), 'yyyy-MM')
    )

    let generated = 0
    for (const month of months) {
      const monthKey = format(month, 'yyyy-MM')
      if (!existingMonths.includes(monthKey)) {
        const vatAmount = contract.monthlyAmount * (contract.vatRate / 100)
        const total = contract.monthlyAmount + vatAmount

        await saveExpense({
          id: uuidv4(),
          description: `Lease ${contract.vehicleBrand} ${contract.vehicleModel} (${contract.licensePlate}) - ${format(month, 'MMMM yyyy', { locale: nl })}`,
          category: 'auto',
          amount: contract.monthlyAmount,
          vatRate: contract.vatRate,
          vatAmount,
          total,
          date: format(startOfMonth(month), 'yyyy-MM-dd'),
        })
        generated++
      }
    }

    if (generated > 0) {
      alert(`${generated} uitgave(n) gegenereerd voor ${contract.vehicleBrand} ${contract.vehicleModel}`)
    } else {
      alert('Alle uitgaven voor deze maanden zijn al aangemaakt')
    }
  }

  // Bijtelling berekening 2026
  const calculateBijtelling = (catalogValue: number, isElectric: boolean) => {
    if (!catalogValue) return { yearly: 0, monthly: 0, percentage: 0 }
    
    if (isElectric) {
      // EV: 16% tot €30.000, 22% daarboven
      const lowPart = Math.min(catalogValue, 30000) * 0.16
      const highPart = Math.max(0, catalogValue - 30000) * 0.22
      const yearly = lowPart + highPart
      return { yearly, monthly: yearly / 12, percentage: (yearly / catalogValue) * 100 }
    } else {
      // Benzine/Diesel: 22%
      const yearly = catalogValue * 0.22
      return { yearly, monthly: yearly / 12, percentage: 22 }
    }
  }

  // Calculate totals
  const activeContracts = contracts.filter(c => c.active)
  const totalMonthly = activeContracts.reduce((sum, c) => sum + c.monthlyAmount, 0)
  const totalMonthlyWithVat = activeContracts.reduce((sum, c) => {
    const vat = c.monthlyAmount * (c.vatRate / 100)
    return sum + c.monthlyAmount + vat
  }, 0)
  const totalYearly = totalMonthlyWithVat * 12

  // Get auto expenses from this year
  const thisYear = new Date().getFullYear()
  const autoExpenses = expenses.filter(e => 
    e.category === 'auto' && 
    e.date.startsWith(thisYear.toString())
  )
  const totalSpentThisYear = autoExpenses.reduce((sum, e) => sum + e.total, 0)

  // Calculate total bijtelling
  const totalBijtelling = activeContracts.reduce((sum, c) => {
    if (c.catalogValue) {
      return sum + calculateBijtelling(c.catalogValue, c.isElectric).yearly
    }
    return sum
  }, 0)

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Zakelijke Auto</h1>
          <p className="text-gray-500 text-sm">Leasecontracten en autokosten</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus size={18} className="inline mr-1" />
          Nieuw Contract
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Car className="text-blue-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Actieve Contracten</p>
          </div>
          <p className="text-2xl font-bold text-blue-600">{activeContracts.length}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Calendar className="text-orange-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Lease/maand</p>
          </div>
          <p className="text-2xl font-bold text-orange-600">{formatCurrency(totalMonthlyWithVat)}</p>
          <p className="text-xs text-gray-400 mt-1">{formatCurrency(totalMonthly)} excl. BTW</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-red-100 rounded-lg">
              <Calculator className="text-red-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Bijtelling/jaar</p>
          </div>
          <p className="text-2xl font-bold text-red-600">{formatCurrency(totalBijtelling)}</p>
          <p className="text-xs text-gray-400 mt-1">{formatCurrency(totalBijtelling / 12)}/maand</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Receipt className="text-purple-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Lease/jaar</p>
          </div>
          <p className="text-2xl font-bold text-purple-600">{formatCurrency(totalYearly)}</p>
        </div>
        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="text-green-600" size={20} />
            </div>
            <p className="text-sm text-gray-500">Geboekt {thisYear}</p>
          </div>
          <p className="text-2xl font-bold text-green-600">{formatCurrency(totalSpentThisYear)}</p>
          <p className="text-xs text-gray-400 mt-1">{autoExpenses.length} uitgaven</p>
        </div>
      </div>

      {/* Contracts list */}
      {contracts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <Car size={48} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500">Nog geen leasecontracten</p>
          <p className="text-sm text-gray-400 mt-1">Voeg je eerste leasecontract toe</p>
        </div>
      ) : (
        <div className="space-y-4">
          {contracts.map(contract => {
            const vatAmount = contract.monthlyAmount * (contract.vatRate / 100)
            const totalMonthly = contract.monthlyAmount + vatAmount
            const start = new Date(contract.startDate)
            const end = new Date(contract.endDate)
            const today = new Date()
            const isActive = !isBefore(end, today) && !isAfter(start, today)
            
            return (
              <div
                key={contract.id}
                className={`bg-white rounded-xl shadow-sm border p-6 ${isActive ? 'border-green-200' : 'border-gray-100'}`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex gap-4">
                    <div className="p-3 bg-blue-100 rounded-xl">
                      <Car className="text-blue-600" size={32} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">
                          {contract.vehicleBrand} {contract.vehicleModel}
                        </h3>
                        {contract.isElectric && (
                          <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full flex items-center gap-1">
                            <Zap size={12} /> EV
                          </span>
                        )}
                        {isActive && (
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded-full">
                            Actief
                          </span>
                        )}
                      </div>
                      <p className="text-gray-500">{contract.licensePlate}</p>
                      <p className="text-sm text-gray-400 mt-1">
                        {format(start, 'd MMM yyyy', { locale: nl })} - {format(end, 'd MMM yyyy', { locale: nl })}
                      </p>
                      {contract.supplier && (
                        <p className="text-sm text-gray-400">Leverancier: {contract.supplier}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-blue-600">{formatCurrency(contract.monthlyAmount * (1 + contract.vatRate / 100))}</p>
                    <p className="text-sm text-gray-500">lease per maand incl. BTW</p>
                    <p className="text-xs text-gray-400">{formatCurrency(contract.monthlyAmount)} + {contract.vatRate}% BTW</p>
                    {contract.catalogValue && (
                      <div className="mt-2 p-2 bg-red-50 rounded-lg">
                        <p className="text-sm text-red-700 font-medium">
                          Bijtelling: {formatCurrency(calculateBijtelling(contract.catalogValue, contract.isElectric).monthly)}/mnd
                        </p>
                        <p className="text-xs text-red-500">
                          {formatCurrency(calculateBijtelling(contract.catalogValue, contract.isElectric).yearly)}/jaar
                          ({calculateBijtelling(contract.catalogValue, contract.isElectric).percentage.toFixed(1)}%)
                        </p>
                      </div>
                    )}
                    <div className="flex gap-2 mt-3 justify-end">
                      <Button
                        variant="secondary"
                        onClick={() => generateExpenses(contract)}
                        className="text-sm"
                      >
                        <Receipt size={14} className="inline mr-1" />
                        Genereer Uitgaven
                      </Button>
                      <button
                        onClick={() => openModal(contract)}
                        className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded text-sm"
                      >
                        Bewerken
                      </button>
                      <button
                        onClick={() => handleDelete(contract.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Info box */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-xl p-4">
        <p className="text-blue-800 font-medium">💡 Tip</p>
        <p className="text-blue-700 text-sm">
          Klik op "Genereer Uitgaven" om automatisch maandelijkse uitgaven aan te maken voor alle 
          verstreken maanden van het leasecontract. Deze komen in de categorie "Auto" terecht.
        </p>
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); resetForm(); }}
        title={editingContract ? 'Contract Bewerken' : 'Nieuw Leasecontract'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Merk
              </label>
              <input
                type="text"
                required
                value={formData.vehicleBrand}
                onChange={e => setFormData({ ...formData, vehicleBrand: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="BMW"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Model
              </label>
              <input
                type="text"
                required
                value={formData.vehicleModel}
                onChange={e => setFormData({ ...formData, vehicleModel: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="I5"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kenteken
              </label>
              <input
                type="text"
                required
                value={formData.licensePlate}
                onChange={e => setFormData({ ...formData, licensePlate: e.target.value.toUpperCase() })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="JKL-91-R"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cataloguswaarde
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.catalogValue}
                onChange={e => setFormData({ ...formData, catalogValue: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="75000"
              />
              <p className="text-xs text-gray-400 mt-1">Voor bijtelling berekening</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
            <input
              type="checkbox"
              id="isElectric"
              checked={formData.isElectric}
              onChange={e => setFormData({ ...formData, isElectric: e.target.checked })}
              className="w-5 h-5 text-green-600 rounded"
            />
            <label htmlFor="isElectric" className="flex items-center gap-2">
              <Zap size={18} className="text-green-600" />
              <span className="font-medium">Elektrische auto</span>
              <span className="text-sm text-gray-500">(16% bijtelling tot €30.000)</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Maandbedrag (excl. BTW)
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={formData.monthlyAmount}
                onChange={e => setFormData({ ...formData, monthlyAmount: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="900.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                BTW tarief
              </label>
              <select
                value={formData.vatRate}
                onChange={e => setFormData({ ...formData, vatRate: parseInt(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              >
                <option value={21}>21%</option>
                <option value={9}>9%</option>
                <option value={0}>0%</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Startdatum
              </label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Einddatum
              </label>
              <input
                type="date"
                required
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Leverancier (optioneel)
            </label>
            <input
              type="text"
              value={formData.supplier}
              onChange={e => setFormData({ ...formData, supplier: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Autobedrijf"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notities (optioneel)
            </label>
            <textarea
              value={formData.notes}
              onChange={e => setFormData({ ...formData, notes: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setIsModalOpen(false); resetForm(); }}
            >
              Annuleren
            </Button>
            <Button type="submit">
              {editingContract ? 'Opslaan' : 'Toevoegen'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
