'use client'

import { format } from 'date-fns'
import { getInvoices, getQuotes, getTaxAssessments, getSettings } from './storage'

function formatICSDate(date: Date): string {
  return format(date, "yyyyMMdd'T'HHmmss")
}

function formatICSDateOnly(date: Date): string {
  return format(date, 'yyyyMMdd')
}

function escapeICS(text: string): string {
  return text.replace(/[,;\\]/g, '\\$&').replace(/\n/g, '\\n')
}

export function generateCalendarICS(): string {
  const invoices = getInvoices()
  const quotes = getQuotes()
  const taxAssessments = getTaxAssessments()
  const settings = getSettings()

  const events: string[] = []

  // Factuur vervaldatums
  invoices
    .filter(inv => !inv.paid && inv.dueDate)
    .forEach(inv => {
      const dueDate = new Date(inv.dueDate)
      events.push(`BEGIN:VEVENT
UID:invoice-${inv.id}@zzp-boekhouding
DTSTAMP:${formatICSDate(new Date())}
DTSTART;VALUE=DATE:${formatICSDateOnly(dueDate)}
SUMMARY:💰 Factuur ${inv.number} vervalt
DESCRIPTION:Factuur ${inv.number} voor ${escapeICS(inv.client)} vervalt vandaag.\\nBedrag: €${inv.total.toFixed(2)}
CATEGORIES:Facturen
END:VEVENT`)
    })

  // Offerte geldigheidsdatums
  quotes
    .filter(q => q.status === 'sent' && q.validUntil)
    .forEach(q => {
      const validDate = new Date(q.validUntil)
      events.push(`BEGIN:VEVENT
UID:quote-${q.id}@zzp-boekhouding
DTSTAMP:${formatICSDate(new Date())}
DTSTART;VALUE=DATE:${formatICSDateOnly(validDate)}
SUMMARY:📋 Offerte ${q.number} verloopt
DESCRIPTION:Offerte ${q.number} voor ${escapeICS(q.client)} verloopt vandaag.\\nBedrag: €${q.total.toFixed(2)}
CATEGORIES:Offertes
END:VEVENT`)
    })

  // Belastingaanslagen betalingen
  taxAssessments
    .filter(ta => ta.status !== 'paid' && ta.dueDate)
    .forEach(ta => {
      const dueDate = new Date(ta.dueDate)
      events.push(`BEGIN:VEVENT
UID:tax-${ta.id}@zzp-boekhouding
DTSTAMP:${formatICSDate(new Date())}
DTSTART;VALUE=DATE:${formatICSDateOnly(dueDate)}
SUMMARY:🏛️ Belasting ${ta.year} betalen
DESCRIPTION:${ta.type === 'voorlopig' ? 'Voorlopige' : 'Definitieve'} aanslag ${ta.year}\\nNog te betalen: €${(ta.totalAmount - ta.paidAmount).toFixed(2)}
CATEGORIES:Belasting
END:VEVENT`)
    })

  // BTW aangiftes (elk kwartaal)
  const currentYear = new Date().getFullYear()
  const btwDates = [
    { month: 4, day: 30, quarter: 'Q1' },
    { month: 7, day: 31, quarter: 'Q2' },
    { month: 10, day: 31, quarter: 'Q3' },
    { month: 1, day: 31, quarter: 'Q4', nextYear: true },
  ]

  btwDates.forEach(btw => {
    const year = btw.nextYear ? currentYear + 1 : currentYear
    const date = new Date(year, btw.month - 1, btw.day)
    if (date > new Date()) {
      events.push(`BEGIN:VEVENT
UID:btw-${btw.quarter}-${currentYear}@zzp-boekhouding
DTSTAMP:${formatICSDate(new Date())}
DTSTART;VALUE=DATE:${formatICSDateOnly(date)}
SUMMARY:📊 BTW Aangifte ${btw.quarter} ${btw.nextYear ? currentYear : currentYear}
DESCRIPTION:Deadline voor BTW aangifte ${btw.quarter} ${btw.nextYear ? currentYear : currentYear}
CATEGORIES:BTW
END:VEVENT`)
    }
  })

  const calendar = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//ZZP Boekhouding//NL
CALSCALE:GREGORIAN
METHOD:PUBLISH
X-WR-CALNAME:${settings.companyName || 'ZZP'} Boekhouding
X-WR-TIMEZONE:Europe/Amsterdam
${events.join('\n')}
END:VCALENDAR`

  return calendar
}

export function downloadCalendarICS(): void {
  const icsContent = generateCalendarICS()
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'zzp-boekhouding-kalender.ics'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
