import { supabase } from './supabase'
import { Invoice, Expense, Client, TimeEntry, BusinessSettings, Quote, Project, TaxAssessment, MileageEntry, RecurringInvoice } from './types'

// Helper to convert snake_case to camelCase
function toCamelCase(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const key in obj) {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
    result[camelKey] = obj[key]
  }
  return result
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

// Settings
export async function getSettingsDB(): Promise<BusinessSettings> {
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .limit(1)
    .single()
  
  if (error || !data) {
    return getDefaultSettings()
  }
  
  return toCamelCase(data) as unknown as BusinessSettings
}

export async function saveSettingsDB(settings: BusinessSettings): Promise<void> {
  const snakeSettings = toSnakeCase(settings as unknown as Record<string, unknown>)
  
  const { data: existing } = await supabase.from('settings').select('id').limit(1).single()
  
  if (existing) {
    await supabase.from('settings').update(snakeSettings).eq('id', existing.id)
  } else {
    await supabase.from('settings').insert(snakeSettings)
  }
}

function getDefaultSettings(): BusinessSettings {
  return {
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
  }
}

// Clients
export async function getClientsDB(): Promise<Client[]> {
  const { data, error } = await supabase.from('clients').select('*').order('name')
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as Client)
}

export async function saveClientDB(client: Client): Promise<void> {
  const snakeClient = toSnakeCase(client as unknown as Record<string, unknown>)
  await supabase.from('clients').upsert(snakeClient)
}

export async function deleteClientDB(id: string): Promise<void> {
  await supabase.from('clients').delete().eq('id', id)
}

export async function getClientByIdDB(id: string): Promise<Client | undefined> {
  const { data } = await supabase.from('clients').select('*').eq('id', id).single()
  if (!data) return undefined
  return toCamelCase(data) as unknown as Client
}

// Invoices
export async function getInvoicesDB(): Promise<Invoice[]> {
  const { data, error } = await supabase.from('invoices').select('*').order('date', { ascending: false })
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as Invoice)
}

export async function saveInvoiceDB(invoice: Invoice): Promise<void> {
  const snakeInvoice = toSnakeCase(invoice as unknown as Record<string, unknown>)
  await supabase.from('invoices').upsert(snakeInvoice)
}

export async function deleteInvoiceDB(id: string): Promise<void> {
  await supabase.from('invoices').delete().eq('id', id)
}

// Expenses
export async function getExpensesDB(): Promise<Expense[]> {
  const { data, error } = await supabase.from('expenses').select('*').order('date', { ascending: false })
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as Expense)
}

export async function saveExpenseDB(expense: Expense): Promise<void> {
  const snakeExpense = toSnakeCase(expense as unknown as Record<string, unknown>)
  await supabase.from('expenses').upsert(snakeExpense)
}

export async function deleteExpenseDB(id: string): Promise<void> {
  await supabase.from('expenses').delete().eq('id', id)
}

// Time Entries
export async function getTimeEntriesDB(): Promise<TimeEntry[]> {
  const { data, error } = await supabase.from('time_entries').select('*').order('date', { ascending: false })
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as TimeEntry)
}

export async function saveTimeEntryDB(entry: TimeEntry): Promise<void> {
  const snakeEntry = toSnakeCase(entry as unknown as Record<string, unknown>)
  await supabase.from('time_entries').upsert(snakeEntry)
}

export async function deleteTimeEntryDB(id: string): Promise<void> {
  await supabase.from('time_entries').delete().eq('id', id)
}

// Projects
export async function getProjectsDB(): Promise<Project[]> {
  const { data, error } = await supabase.from('projects').select('*').order('name')
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as Project)
}

export async function saveProjectDB(project: Project): Promise<void> {
  const snakeProject = toSnakeCase(project as unknown as Record<string, unknown>)
  await supabase.from('projects').upsert(snakeProject)
}

export async function deleteProjectDB(id: string): Promise<void> {
  await supabase.from('projects').delete().eq('id', id)
}

// Quotes
export async function getQuotesDB(): Promise<Quote[]> {
  const { data, error } = await supabase.from('quotes').select('*').order('date', { ascending: false })
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as Quote)
}

export async function saveQuoteDB(quote: Quote): Promise<void> {
  const snakeQuote = toSnakeCase(quote as unknown as Record<string, unknown>)
  await supabase.from('quotes').upsert(snakeQuote)
}

export async function deleteQuoteDB(id: string): Promise<void> {
  await supabase.from('quotes').delete().eq('id', id)
}

// Tax Assessments
export async function getTaxAssessmentsDB(): Promise<TaxAssessment[]> {
  const { data, error } = await supabase.from('tax_assessments').select('*').order('year', { ascending: false })
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as TaxAssessment)
}

export async function saveTaxAssessmentDB(assessment: TaxAssessment): Promise<void> {
  const snakeAssessment = toSnakeCase(assessment as unknown as Record<string, unknown>)
  await supabase.from('tax_assessments').upsert(snakeAssessment)
}

export async function deleteTaxAssessmentDB(id: string): Promise<void> {
  await supabase.from('tax_assessments').delete().eq('id', id)
}

// Mileage Entries
export async function getMileageEntriesDB(): Promise<MileageEntry[]> {
  const { data, error } = await supabase.from('mileage_entries').select('*').order('date', { ascending: false })
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as MileageEntry)
}

export async function saveMileageEntryDB(entry: MileageEntry): Promise<void> {
  const snakeEntry = toSnakeCase(entry as unknown as Record<string, unknown>)
  await supabase.from('mileage_entries').upsert(snakeEntry)
}

export async function deleteMileageEntryDB(id: string): Promise<void> {
  await supabase.from('mileage_entries').delete().eq('id', id)
}

// Recurring Invoices
export async function getRecurringInvoicesDB(): Promise<RecurringInvoice[]> {
  const { data, error } = await supabase.from('recurring_invoices').select('*')
  if (error || !data) return []
  return data.map(row => toCamelCase(row) as unknown as RecurringInvoice)
}

export async function saveRecurringInvoiceDB(invoice: RecurringInvoice): Promise<void> {
  const snakeInvoice = toSnakeCase(invoice as unknown as Record<string, unknown>)
  await supabase.from('recurring_invoices').upsert(snakeInvoice)
}

export async function deleteRecurringInvoiceDB(id: string): Promise<void> {
  await supabase.from('recurring_invoices').delete().eq('id', id)
}
