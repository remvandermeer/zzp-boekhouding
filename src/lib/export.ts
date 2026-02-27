'use client'

import { format } from 'date-fns'
import { 
  getInvoices, 
  getExpenses, 
  getClients, 
  getTimeEntries, 
  getQuotes, 
  getProjects, 
  getTaxAssessments,
  getSettings 
} from './storage'

export function exportAllDataJSON(): void {
  const data = {
    exportDate: new Date().toISOString(),
    version: '1.0',
    settings: getSettings(),
    clients: getClients(),
    projects: getProjects(),
    invoices: getInvoices(),
    quotes: getQuotes(),
    expenses: getExpenses(),
    timeEntries: getTimeEntries(),
    taxAssessments: getTaxAssessments(),
  }

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  downloadBlob(blob, `zzp-backup-${format(new Date(), 'yyyy-MM-dd')}.json`)
}

export function exportInvoicesCSV(): void {
  const invoices = getInvoices()
  const headers = ['Nummer', 'Klant', 'Betreft', 'Datum', 'Vervaldatum', 'Bedrag', 'BTW', 'Totaal', 'Betaald']
  
  const rows = invoices.map(inv => [
    inv.number,
    `"${inv.client}"`,
    `"${inv.subject || inv.description}"`,
    inv.date,
    inv.dueDate,
    inv.amount.toFixed(2),
    inv.vatAmount.toFixed(2),
    inv.total.toFixed(2),
    inv.paid ? 'Ja' : 'Nee'
  ])

  const csv = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  downloadBlob(blob, `facturen-${format(new Date(), 'yyyy-MM-dd')}.csv`)
}

export function exportExpensesCSV(): void {
  const expenses = getExpenses()
  const headers = ['Datum', 'Omschrijving', 'Categorie', 'Bedrag', 'BTW', 'Totaal']
  
  const rows = expenses.map(exp => [
    exp.date,
    `"${exp.description}"`,
    exp.category,
    exp.amount.toFixed(2),
    exp.vatAmount.toFixed(2),
    exp.total.toFixed(2)
  ])

  const csv = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  downloadBlob(blob, `uitgaven-${format(new Date(), 'yyyy-MM-dd')}.csv`)
}

export function exportTimeEntriesCSV(): void {
  const entries = getTimeEntries()
  const headers = ['Datum', 'Klant', 'Project', 'Omschrijving', 'Uren', 'Uurtarief', 'Totaal', 'Gefactureerd']
  
  const rows = entries.map(entry => [
    entry.date,
    `"${entry.clientName}"`,
    `"${entry.projectName}"`,
    `"${entry.description}"`,
    entry.hours.toString(),
    entry.hourlyRate.toFixed(2),
    entry.total.toFixed(2),
    entry.invoiced ? 'Ja' : 'Nee'
  ])

  const csv = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  downloadBlob(blob, `uren-${format(new Date(), 'yyyy-MM-dd')}.csv`)
}

export function exportClientsCSV(): void {
  const clients = getClients()
  const headers = ['Naam', 'Email', 'Telefoon', 'Adres', 'Postcode', 'Plaats', 'KVK', 'BTW']
  
  const rows = clients.map(client => [
    `"${client.name}"`,
    client.email,
    client.phone,
    `"${client.address}"`,
    client.postalCode,
    client.city,
    client.kvkNumber,
    client.vatNumber
  ])

  const csv = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n')
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
  downloadBlob(blob, `klanten-${format(new Date(), 'yyyy-MM-dd')}.csv`)
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function importDataJSON(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string)
        
        if (data.clients) localStorage.setItem('zzp_clients', JSON.stringify(data.clients))
        if (data.projects) localStorage.setItem('zzp_projects', JSON.stringify(data.projects))
        if (data.invoices) localStorage.setItem('zzp_invoices', JSON.stringify(data.invoices))
        if (data.quotes) localStorage.setItem('zzp_quotes', JSON.stringify(data.quotes))
        if (data.expenses) localStorage.setItem('zzp_expenses', JSON.stringify(data.expenses))
        if (data.timeEntries) localStorage.setItem('zzp_time_entries', JSON.stringify(data.timeEntries))
        if (data.taxAssessments) localStorage.setItem('zzp_tax_assessments', JSON.stringify(data.taxAssessments))
        if (data.settings) localStorage.setItem('zzp_settings', JSON.stringify(data.settings))
        
        resolve(true)
      } catch {
        resolve(false)
      }
    }
    reader.readAsText(file)
  })
}
