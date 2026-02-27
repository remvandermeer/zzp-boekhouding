'use client'

import { Invoice, Expense, Client, TimeEntry, BusinessSettings, Quote, Project, TaxAssessment, MileageEntry, RecurringInvoice } from './types'

const INVOICES_KEY = 'zzp_invoices'
const EXPENSES_KEY = 'zzp_expenses'
const CLIENTS_KEY = 'zzp_clients'
const TIME_ENTRIES_KEY = 'zzp_time_entries'
const SETTINGS_KEY = 'zzp_settings'
const QUOTES_KEY = 'zzp_quotes'
const PROJECTS_KEY = 'zzp_projects'
const TAX_ASSESSMENTS_KEY = 'zzp_tax_assessments'
const MILEAGE_KEY = 'zzp_mileage'
const RECURRING_INVOICES_KEY = 'zzp_recurring_invoices'

export function getInvoices(): Invoice[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(INVOICES_KEY)
  return data ? JSON.parse(data) : []
}

export function saveInvoice(invoice: Invoice): void {
  const invoices = getInvoices()
  const index = invoices.findIndex(i => i.id === invoice.id)
  if (index >= 0) {
    invoices[index] = invoice
  } else {
    invoices.push(invoice)
  }
  localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices))
}

export function deleteInvoice(id: string): void {
  const invoices = getInvoices().filter(i => i.id !== id)
  localStorage.setItem(INVOICES_KEY, JSON.stringify(invoices))
}

export function getExpenses(): Expense[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(EXPENSES_KEY)
  return data ? JSON.parse(data) : []
}

export function saveExpense(expense: Expense): void {
  const expenses = getExpenses()
  const index = expenses.findIndex(e => e.id === expense.id)
  if (index >= 0) {
    expenses[index] = expense
  } else {
    expenses.push(expense)
  }
  localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses))
}

export function deleteExpense(id: string): void {
  const expenses = getExpenses().filter(e => e.id !== id)
  localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses))
}

export function getNextInvoiceNumber(): string {
  const invoices = getInvoices()
  const year = new Date().getFullYear()
  const yearInvoices = invoices.filter(i => i.number.startsWith(year.toString()))
  const nextNum = yearInvoices.length + 1
  return `${year}-${String(nextNum).padStart(4, '0')}`
}

// Clients
export function getClients(): Client[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(CLIENTS_KEY)
  return data ? JSON.parse(data) : []
}

export function saveClient(client: Client): void {
  const clients = getClients()
  const index = clients.findIndex(c => c.id === client.id)
  if (index >= 0) {
    clients[index] = client
  } else {
    clients.push(client)
  }
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients))
}

export function deleteClient(id: string): void {
  const clients = getClients().filter(c => c.id !== id)
  localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients))
}

export function getClientById(id: string): Client | undefined {
  return getClients().find(c => c.id === id)
}

// Time Entries
export function getTimeEntries(): TimeEntry[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(TIME_ENTRIES_KEY)
  return data ? JSON.parse(data) : []
}

export function saveTimeEntry(entry: TimeEntry): void {
  const entries = getTimeEntries()
  const index = entries.findIndex(e => e.id === entry.id)
  if (index >= 0) {
    entries[index] = entry
  } else {
    entries.push(entry)
  }
  localStorage.setItem(TIME_ENTRIES_KEY, JSON.stringify(entries))
}

export function deleteTimeEntry(id: string): void {
  const entries = getTimeEntries().filter(e => e.id !== id)
  localStorage.setItem(TIME_ENTRIES_KEY, JSON.stringify(entries))
}

// Business Settings
export function getSettings(): BusinessSettings {
  if (typeof window === 'undefined') return getDefaultSettings()
  const data = localStorage.getItem(SETTINGS_KEY)
  return data ? JSON.parse(data) : getDefaultSettings()
}

export function saveSettings(settings: BusinessSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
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
    website: 'www.remmac.nl',
    paymentTermDays: 14,
    invoicePrefix: '',
    tagline: 'content creator',
    termsAndConditions: `ALGEMENE PRODUKTIE- EN LEVERINGSVOORWAARDEN REMMAC

Artikel 1: Toepasselijkheid
Op alle offertes, orders en overeenkomsten waarbij Remmac als Verkoper, Verhuurder en/of Opdrachtnemer optreedt, zijn uitsluitend deze Algemene Voorwaarden van toepassing.

Artikel 5: Prijzen
De vermelde prijzen zijn exclusief BTW, tenzij anders vermeld.

Artikel 13: Betalingscondities
Betaling dient te geschieden binnen 14 dagen na factuurdatum. Bij overschrijding is Remmac gerechtigd een vertragingsrente van 1,5% per maand te berekenen.

Artikel 16: Toepasselijk recht
Op alle overeenkomsten is uitsluitend Nederlands recht van toepassing.

Volledige voorwaarden op aanvraag beschikbaar.`,
  }
}

// Quotes
export function getQuotes(): Quote[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(QUOTES_KEY)
  return data ? JSON.parse(data) : []
}

export function saveQuote(quote: Quote): void {
  const quotes = getQuotes()
  const index = quotes.findIndex(q => q.id === quote.id)
  if (index >= 0) {
    quotes[index] = quote
  } else {
    quotes.push(quote)
  }
  localStorage.setItem(QUOTES_KEY, JSON.stringify(quotes))
}

export function deleteQuote(id: string): void {
  const quotes = getQuotes().filter(q => q.id !== id)
  localStorage.setItem(QUOTES_KEY, JSON.stringify(quotes))
}

export function getNextQuoteNumber(): string {
  const quotes = getQuotes()
  const year = new Date().getFullYear().toString().slice(-2)
  const yearQuotes = quotes.filter(q => q.number.includes(`-${year}`))
  const nextNum = yearQuotes.length + 1
  return `OFF-${String(nextNum).padStart(2, '0')}-${year}`
}

// Projects
export function getProjects(): Project[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(PROJECTS_KEY)
  return data ? JSON.parse(data) : []
}

export function saveProject(project: Project): void {
  const projects = getProjects()
  const index = projects.findIndex(p => p.id === project.id)
  if (index >= 0) {
    projects[index] = project
  } else {
    projects.push(project)
  }
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
}

export function deleteProject(id: string): void {
  const projects = getProjects().filter(p => p.id !== id)
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
}

export function getProjectById(id: string): Project | undefined {
  return getProjects().find(p => p.id === id)
}

// Tax Assessments
export function getTaxAssessments(): TaxAssessment[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(TAX_ASSESSMENTS_KEY)
  return data ? JSON.parse(data) : []
}

export function saveTaxAssessment(assessment: TaxAssessment): void {
  const assessments = getTaxAssessments()
  const index = assessments.findIndex(a => a.id === assessment.id)
  if (index >= 0) {
    assessments[index] = assessment
  } else {
    assessments.push(assessment)
  }
  localStorage.setItem(TAX_ASSESSMENTS_KEY, JSON.stringify(assessments))
}

export function deleteTaxAssessment(id: string): void {
  const assessments = getTaxAssessments().filter(a => a.id !== id)
  localStorage.setItem(TAX_ASSESSMENTS_KEY, JSON.stringify(assessments))
}

// Mileage
export function getMileageEntries(): MileageEntry[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(MILEAGE_KEY)
  return data ? JSON.parse(data) : []
}

export function saveMileageEntry(entry: MileageEntry): void {
  const entries = getMileageEntries()
  const index = entries.findIndex(e => e.id === entry.id)
  if (index >= 0) {
    entries[index] = entry
  } else {
    entries.push(entry)
  }
  localStorage.setItem(MILEAGE_KEY, JSON.stringify(entries))
}

export function deleteMileageEntry(id: string): void {
  const entries = getMileageEntries().filter(e => e.id !== id)
  localStorage.setItem(MILEAGE_KEY, JSON.stringify(entries))
}

// Recurring Invoices
export function getRecurringInvoices(): RecurringInvoice[] {
  if (typeof window === 'undefined') return []
  const data = localStorage.getItem(RECURRING_INVOICES_KEY)
  return data ? JSON.parse(data) : []
}

export function saveRecurringInvoice(invoice: RecurringInvoice): void {
  const invoices = getRecurringInvoices()
  const index = invoices.findIndex(i => i.id === invoice.id)
  if (index >= 0) {
    invoices[index] = invoice
  } else {
    invoices.push(invoice)
  }
  localStorage.setItem(RECURRING_INVOICES_KEY, JSON.stringify(invoices))
}

export function deleteRecurringInvoice(id: string): void {
  const invoices = getRecurringInvoices().filter(i => i.id !== id)
  localStorage.setItem(RECURRING_INVOICES_KEY, JSON.stringify(invoices))
}
