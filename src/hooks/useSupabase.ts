'use client'

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { Invoice, Expense, Client, TimeEntry, BusinessSettings, Quote, Project, TaxAssessment, MileageEntry, RecurringInvoice } from '@/lib/types'

// Helper to convert snake_case to camelCase
function toCamelCase<T>(obj: Record<string, unknown>): T {
  const result: Record<string, unknown> = {}
  for (const key in obj) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    result[camelKey] = obj[key]
  }
  return result as T
}

// Helper to convert camelCase to snake_case
function toSnakeCase(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const key in obj) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
    result[snakeKey] = obj[key]
  }
  return result
}

// Generic hook for CRUD operations
function useSupabaseTable<T extends { id: string }>(tableName: string, orderBy?: string) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    let query = supabase.from(tableName).select('*')
    if (orderBy) {
      query = query.order(orderBy, { ascending: true })
    }
    const { data: rows, error } = await query
    if (error) {
      console.error('Supabase fetch error:', error)
    }
    if (rows) {
      console.log(`Fetched ${rows.length} rows from ${tableName}`)
      setData(rows.map(row => toCamelCase<T>(row)))
    }
    setLoading(false)
  }, [tableName, orderBy])

  useEffect(() => {
    fetch()
  }, [fetch])

  const save = async (item: T) => {
    const snakeItem = toSnakeCase(item as unknown as Record<string, unknown>)
    console.log('Saving to', tableName, ':', snakeItem)
    const { data, error } = await supabase.from(tableName).upsert(snakeItem).select()
    if (error) {
      console.error('Supabase save error:', error)
      alert(`Fout bij opslaan: ${error.message}`)
    } else {
      console.log('Saved successfully:', data)
    }
    await fetch()
  }

  const remove = async (id: string) => {
    await supabase.from(tableName).delete().eq('id', id)
    await fetch()
  }

  return { data, loading, fetch, save, remove }
}

// Specific hooks
export function useClients() {
  return useSupabaseTable<Client>('clients', 'name')
}

export function useInvoices() {
  return useSupabaseTable<Invoice>('invoices', 'date')
}

export function useExpenses() {
  return useSupabaseTable<Expense>('expenses', 'date')
}

export function useTimeEntries() {
  return useSupabaseTable<TimeEntry>('time_entries', 'date')
}

export function useProjects() {
  return useSupabaseTable<Project>('projects', 'name')
}

export function useQuotes() {
  return useSupabaseTable<Quote>('quotes', 'date')
}

export function useTaxAssessments() {
  return useSupabaseTable<TaxAssessment>('tax_assessments', 'year')
}

export function useMileageEntries() {
  return useSupabaseTable<MileageEntry>('mileage_entries', 'date')
}

export function useRecurringInvoices() {
  return useSupabaseTable<RecurringInvoice>('recurring_invoices')
}

// Bank transactions type
interface BankTransaction {
  id: string
  date: string
  description: string
  amount: number
  counterparty: string
  type: 'income' | 'expense'
  matched: boolean
  matchedToId?: string
  matchedToType?: string
}

export function useBankTransactions() {
  return useSupabaseTable<BankTransaction>('bank_transactions', 'date')
}

// Settings hook (singleton)
export function useSettings() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null)
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .limit(1)
      .single()
    
    if (!error && data) {
      setSettings(toCamelCase<BusinessSettings>(data))
    } else {
      // Return defaults if no settings found
      setSettings({
        companyName: 'REMMAC',
        address: 'Dorpsdijk 15',
        postalCode: '4156AK',
        city: 'Rumpt',
        phone: '0682454210',
        email: 'remmac@me.com',
        kvkNumber: '27352161',
        vatNumber: 'NL002115801B31',
        iban: 'NL51INGB0005578930',
        logo: '',
        website: 'www.remmac.nl',
        paymentTermDays: 14,
        tagline: 'content creator',
        termsAndConditions: '',
      })
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetch()
  }, [fetch])

  const save = async (newSettings: BusinessSettings) => {
    const snakeSettings = toSnakeCase(newSettings as unknown as Record<string, unknown>)
    
    const { data: existing } = await supabase.from('settings').select('id').limit(1).single()
    
    if (existing) {
      await supabase.from('settings').update(snakeSettings).eq('id', existing.id)
    } else {
      await supabase.from('settings').insert(snakeSettings)
    }
    
    setSettings(newSettings)
  }

  return { settings, loading, save, fetch }
}

// Get single client by ID
export async function getClientById(id: string): Promise<Client | undefined> {
  const { data } = await supabase.from('clients').select('*').eq('id', id).single()
  if (!data) return undefined
  return toCamelCase<Client>(data)
}

// Document type
export interface Document {
  id: string
  name: string
  type: 'bon' | 'factuur'
  fileData: string
  fileType: string
  date: string
  year: number
  month: number
  linkedExpenseId?: string
  linkedInvoiceId?: string
  description?: string
}

export function useDocuments() {
  return useSupabaseTable<Document>('documents', 'date')
}

// Lease contract type
export interface LeaseContract {
  id: string
  vehicleBrand: string
  vehicleModel: string
  licensePlate: string
  monthlyAmount: number
  vatRate: number
  startDate: string
  endDate: string
  supplier?: string
  notes?: string
  active: boolean
  isElectric: boolean
  catalogValue?: number
}

export function useLeaseContracts() {
  return useSupabaseTable<LeaseContract>('lease_contracts', 'start_date')
}
