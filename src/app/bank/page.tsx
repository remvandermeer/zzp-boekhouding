'use client'

import { useState } from 'react'
import { Upload, Check, CreditCard } from 'lucide-react'
import Button from '@/components/Button'
import { useInvoices, useExpenses, useBankTransactions } from '@/hooks/useSupabase'
import { Expense, CATEGORIES } from '@/lib/types'
import { v4 as uuidv4 } from 'uuid'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'

interface BankTransaction {
  id: string
  date: string
  description: string
  amount: number
  counterparty: string
  matched: boolean
  matchedTo?: string
  type: 'income' | 'expense'
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export default function BankPage() {
  const [transactions, setTransactions] = useState<BankTransaction[]>([])
  const { data: invoices, save: saveInvoice } = useInvoices()
  const { data: expenses, save: saveExpense } = useExpenses()
  const { data: savedTransactions, save: saveBankTransaction } = useBankTransactions()
  const [importing, setImporting] = useState(false)

  const parseCSV = (text: string): BankTransaction[] => {
    const lines = text.split('\n').filter(line => line.trim())
    const results: BankTransaction[] = []
    
    if (lines.length < 2) return results

    // Parse header to find column indices
    const headerLine = lines[0]
    const headers: string[] = []
    let current = ''
    let inQuotes = false
    
    for (const char of headerLine) {
      if (char === '"') {
        inQuotes = !inQuotes
      } else if (char === ';' && !inQuotes) {
        headers.push(current.trim().toLowerCase())
        current = ''
      } else {
        current += char
      }
    }
    headers.push(current.trim().toLowerCase())

    // Find ING column indices
    const dateIdx = headers.findIndex(h => h === 'datum')
    const nameIdx = headers.findIndex(h => h.includes('naam'))
    const amountIdx = headers.findIndex(h => h.includes('bedrag'))
    const directionIdx = headers.findIndex(h => h.includes('af bij'))
    const descIdx = headers.findIndex(h => h.includes('mededeling'))

    // Skip header line
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]
      if (!line.trim()) continue
      
      // Parse fields
      const fields: string[] = []
      current = ''
      inQuotes = false
      
      for (const char of line) {
        if (char === '"') {
          inQuotes = !inQuotes
        } else if (char === ';' && !inQuotes) {
          fields.push(current.trim())
          current = ''
        } else {
          current += char
        }
      }
      fields.push(current.trim())

      // Extract data based on ING format
      let date = ''
      let counterparty = ''
      let amount = 0
      let isExpense = true
      let description = ''

      // Date (YYYYMMDD format)
      if (dateIdx >= 0 && fields[dateIdx]) {
        const d = fields[dateIdx]
        if (/^\d{8}$/.test(d)) {
          date = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`
        }
      }

      // Name/Counterparty
      if (nameIdx >= 0 && fields[nameIdx]) {
        counterparty = fields[nameIdx]
      }

      // Amount (Dutch format: comma as decimal separator)
      if (amountIdx >= 0 && fields[amountIdx]) {
        const amountStr = fields[amountIdx].replace('.', '').replace(',', '.')
        amount = parseFloat(amountStr) || 0
      }

      // Direction (Af = expense, Bij = income)
      if (directionIdx >= 0 && fields[directionIdx]) {
        isExpense = fields[directionIdx].toLowerCase() === 'af'
      }

      // Description/Mededelingen
      if (descIdx >= 0 && fields[descIdx]) {
        description = fields[descIdx]
      }

      if (date && amount > 0) {
        results.push({
          id: uuidv4(),
          date,
          description: description.substring(0, 150),
          amount: amount,
          counterparty,
          matched: false,
          type: isExpense ? 'expense' : 'income',
        })
      }
    }

    return results
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setImporting(true)
    const reader = new FileReader()
    reader.onload = async (event) => {
      const text = event.target?.result as string
      const parsed = parseCSV(text)
      
      // Auto-match transactions and save to database
      const matched: BankTransaction[] = []
      
      for (const tx of parsed) {
        let matchedTx = { ...tx }
        
        // Try to match income to invoices
        if (tx.type === 'income') {
          const matchedInvoice = invoices.find(inv => 
            Math.abs(inv.total - tx.amount) < 0.01 && !inv.paid
          )
          if (matchedInvoice) {
            matchedTx = { ...tx, matched: true, matchedTo: `Factuur ${matchedInvoice.number}` }
            // Auto-mark invoice as paid
            await saveInvoice({ ...matchedInvoice, paid: true })
          }
        }
        
        // Try to match expenses
        if (tx.type === 'expense') {
          const matchedExpense = expenses.find(exp => 
            Math.abs(exp.total - tx.amount) < 0.01
          )
          if (matchedExpense) {
            matchedTx = { ...tx, matched: true, matchedTo: matchedExpense.description }
          }
        }
        
        // Save transaction to database
        await saveBankTransaction({
          id: tx.id,
          date: tx.date,
          description: tx.description,
          amount: tx.amount,
          counterparty: tx.counterparty,
          type: tx.type,
          matched: matchedTx.matched,
          matchedToId: undefined,
          matchedToType: matchedTx.matched ? (tx.type === 'income' ? 'invoice' : 'expense') : undefined,
        })
        
        matched.push(matchedTx)
      }

      setTransactions(matched)
      setImporting(false)
    }
    reader.readAsText(file)
  }

  const createExpenseFromTransaction = async (tx: BankTransaction, category: string) => {
    const vatRate = 21
    const totalAmount = tx.amount
    const amount = totalAmount / (1 + vatRate / 100)
    const vatAmount = totalAmount - amount

    const expense: Expense = {
      id: uuidv4(),
      description: tx.description || tx.counterparty,
      category,
      amount,
      vatRate,
      vatAmount,
      total: totalAmount,
      date: tx.date,
    }

    await saveExpense(expense)
    
    // Mark as matched
    setTransactions(prev => prev.map(t => 
      t.id === tx.id ? { ...t, matched: true, matchedTo: 'Nieuwe uitgave' } : t
    ))
  }

  const unmatchedCount = transactions.filter(t => !t.matched).length
  const incomeTotal = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0)
  const expenseTotal = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0)

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Bankimport</h1>
          <p className="text-gray-500 text-sm mt-1">Importeer transacties van ING, Rabobank, ABN AMRO</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
        <h2 className="font-semibold mb-4">CSV Bestand uploaden</h2>
        <p className="text-sm text-gray-500 mb-4">
          Download een CSV export van je bankrekening en upload deze hier. 
          Transacties worden automatisch gematcht met facturen en uitgaven.
        </p>
        <label className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors">
          <Upload size={18} />
          <span>{importing ? 'Importeren...' : 'Upload CSV'}</span>
          <input
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
            disabled={importing}
          />
        </label>
      </div>

      {transactions.length > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm text-gray-500">Transacties</p>
              <p className="text-2xl font-bold">{transactions.length}</p>
            </div>
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <p className="text-sm text-green-600">Inkomsten</p>
              <p className="text-2xl font-bold text-green-700">{formatCurrency(incomeTotal)}</p>
            </div>
            <div className="bg-red-50 rounded-xl p-4 border border-red-200">
              <p className="text-sm text-red-600">Uitgaven</p>
              <p className="text-2xl font-bold text-red-700">{formatCurrency(expenseTotal)}</p>
            </div>
            <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
              <p className="text-sm text-yellow-600">Niet gematcht</p>
              <p className="text-2xl font-bold text-yellow-700">{unmatchedCount}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left p-4 font-medium text-gray-600">Datum</th>
                  <th className="text-left p-4 font-medium text-gray-600">Omschrijving</th>
                  <th className="text-right p-4 font-medium text-gray-600">Bedrag</th>
                  <th className="text-center p-4 font-medium text-gray-600">Status</th>
                  <th className="text-right p-4 font-medium text-gray-600">Actie</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => (
                  <tr key={tx.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="p-4 text-gray-600">
                      {format(new Date(tx.date), 'd MMM yyyy', { locale: nl })}
                    </td>
                    <td className="p-4">
                      <div className="font-medium">{tx.counterparty || tx.description.substring(0, 40)}</div>
                      <div className="text-sm text-gray-500 truncate max-w-xs">{tx.description}</div>
                    </td>
                    <td className={`p-4 text-right font-medium ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                    <td className="p-4 text-center">
                      {tx.matched ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs">
                          <Check size={14} />
                          {tx.matchedTo}
                        </span>
                      ) : (
                        <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs">
                          Niet gematcht
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right">
                      {!tx.matched && tx.type === 'expense' && (
                        <select
                          onChange={(e) => {
                            if (e.target.value) {
                              createExpenseFromTransaction(tx, e.target.value)
                            }
                          }}
                          className="text-sm border border-gray-300 rounded px-2 py-1"
                          defaultValue=""
                        >
                          <option value="">Toevoegen als uitgave...</option>
                          {CATEGORIES.map(cat => (
                            <option key={cat.value} value={cat.value}>{cat.label}</option>
                          ))}
                        </select>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {transactions.length === 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 text-center">
          <CreditCard className="mx-auto text-blue-400 mb-3" size={48} />
          <h3 className="font-semibold text-blue-800 mb-2">Geen transacties geladen</h3>
          <p className="text-blue-600 text-sm">
            Upload een CSV bestand van je bank om transacties te importeren en te matchen.
          </p>
        </div>
      )}
    </div>
  )
}
