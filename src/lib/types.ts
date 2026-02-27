export interface Client {
  id: string
  name: string
  email: string
  phone: string
  address: string
  postalCode: string
  city: string
  kvkNumber: string
  vatNumber: string
}

export interface Invoice {
  id: string
  number: string
  clientId: string
  client: string
  subject: string
  description: string
  amount: number
  vatRate: number
  vatAmount: number
  total: number
  date: string
  dueDate: string
  paid: boolean
  lines: InvoiceLine[]
}

export interface InvoiceLine {
  description: string
  quantity: number
  unitPrice: number
  vatRate: number
  total: number
}

export interface Expense {
  id: string
  description: string
  category: string
  amount: number
  vatRate: number
  vatAmount: number
  total: number
  date: string
  receipt?: string
  receiptName?: string
}

export interface TimeEntry {
  id: string
  clientId: string
  clientName: string
  projectName: string
  description: string
  date: string
  hours: number
  hourlyRate: number
  total: number
  invoiced: boolean
  invoiceId?: string
}

export interface VatPeriod {
  quarter: string
  year: number
  vatReceived: number
  vatPaid: number
  vatDue: number
}

export type Category = 
  | 'kantoorkosten'
  | 'reiskosten'
  | 'software'
  | 'hardware'
  | 'telefoon'
  | 'verzekeringen'
  | 'auto'
  | 'overig'

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'kantoorkosten', label: 'Kantoorkosten' },
  { value: 'reiskosten', label: 'Reiskosten' },
  { value: 'software', label: 'Software & abonnementen' },
  { value: 'hardware', label: 'Hardware & apparatuur' },
  { value: 'telefoon', label: 'Telefoon & internet' },
  { value: 'verzekeringen', label: 'Verzekeringen' },
  { value: 'auto', label: 'Auto & lease' },
  { value: 'overig', label: 'Overig' },
]

export const VAT_RATES = [0, 9, 21]

export interface BusinessSettings {
  companyName: string
  address: string
  postalCode: string
  city: string
  phone: string
  email: string
  kvkNumber: string
  vatNumber: string
  iban: string
  logo?: string
  website?: string
  paymentTermDays: number
  invoicePrefix?: string
  tagline?: string
  termsAndConditions?: string
}

export interface Quote {
  id: string
  number: string
  clientId: string
  client: string
  subject: string
  lines: InvoiceLine[]
  amount: number
  vatAmount: number
  total: number
  date: string
  validUntil: string
  status: 'draft' | 'sent' | 'accepted' | 'rejected'
  convertedToInvoiceId?: string
}

export interface Project {
  id: string
  name: string
  clientId: string
  clientName: string
  description: string
  status: 'active' | 'completed' | 'on-hold'
  startDate: string
  endDate?: string
  budget?: number
}

export interface TaxAssessment {
  id: string
  year: number
  type: 'voorlopig' | 'definitief'
  category: 'inkomstenbelasting' | 'zvw' | 'premie_vv'
  isRefund: boolean
  isRecalculation: boolean
  assessmentNumber: string
  dateIssued: string
  totalAmount: number
  incomeTax: number
  socialPremiums: number
  healthInsuranceContribution: number
  taxCredits: number
  estimatedProfit: number
  dueDate: string
  paidAmount: number
  status: 'open' | 'partial' | 'paid'
  notes?: string
}

export interface MileageEntry {
  id: string
  date: string
  clientId?: string
  clientName: string
  destination: string
  purpose: string
  kilometers: number
  ratePerKm: number
  total: number
}

export interface RecurringInvoice {
  id: string
  clientId: string
  client: string
  subject: string
  lines: InvoiceLine[]
  amount: number
  vatAmount: number
  total: number
  frequency: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
  nextDate: string
  active: boolean
}
