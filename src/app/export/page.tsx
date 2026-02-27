'use client'

import { useState } from 'react'
import { Download, Upload, Calendar, FileSpreadsheet, Database, CheckCircle } from 'lucide-react'
import Button from '@/components/Button'
import { downloadCalendarICS } from '@/lib/calendar'
import { 
  exportAllDataJSON, 
  exportInvoicesCSV, 
  exportExpensesCSV, 
  exportTimeEntriesCSV,
  exportClientsCSV,
  importDataJSON 
} from '@/lib/export'

export default function ExportPage() {
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle')

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const success = await importDataJSON(file)
      setImportStatus(success ? 'success' : 'error')
      if (success) {
        setTimeout(() => {
          window.location.reload()
        }, 1500)
      }
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Export & Backup</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Database className="text-blue-600" size={24} />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Volledige Backup</h2>
              <p className="text-sm text-gray-500">Alle data als JSON bestand</p>
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-4">
            Download al je gegevens (klanten, facturen, uitgaven, uren, etc.) als één JSON bestand. 
            Dit bestand kun je later weer importeren.
          </p>
          <Button onClick={exportAllDataJSON}>
            <Download size={18} className="inline mr-2" />
            Download Backup
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Upload className="text-green-600" size={24} />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Backup Herstellen</h2>
              <p className="text-sm text-gray-500">Importeer een JSON backup</p>
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-4">
            Herstel je gegevens vanuit een eerder gedownload backup bestand. 
            <strong className="text-red-600"> Let op: dit overschrijft alle huidige data!</strong>
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg cursor-pointer hover:bg-green-700 transition-colors">
            <Upload size={18} />
            <span>Importeer Backup</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
          </label>
          {importStatus === 'success' && (
            <div className="mt-3 flex items-center gap-2 text-green-600">
              <CheckCircle size={18} />
              <span>Import succesvol! Pagina wordt herladen...</span>
            </div>
          )}
          {importStatus === 'error' && (
            <div className="mt-3 text-red-600">
              Import mislukt. Controleer of het een geldig backup bestand is.
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Calendar className="text-purple-600" size={24} />
            </div>
            <div>
              <h2 className="font-semibold text-lg">Kalender Export</h2>
              <p className="text-sm text-gray-500">iCal bestand (.ics)</p>
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-4">
            Exporteer alle belangrijke datums naar je kalender: factuur vervaldatums, 
            BTW deadlines, belasting betalingen en offerte verloopdatums.
          </p>
          <Button onClick={downloadCalendarICS} variant="secondary">
            <Calendar size={18} className="inline mr-2" />
            Download Kalender
          </Button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-orange-100 rounded-lg">
              <FileSpreadsheet className="text-orange-600" size={24} />
            </div>
            <div>
              <h2 className="font-semibold text-lg">CSV Exports</h2>
              <p className="text-sm text-gray-500">Voor Excel/spreadsheets</p>
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-4">
            Exporteer specifieke data als CSV bestand voor gebruik in Excel of andere spreadsheet programma&apos;s.
          </p>
          <div className="flex flex-wrap gap-2">
            <button 
              onClick={exportInvoicesCSV}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
            >
              Facturen
            </button>
            <button 
              onClick={exportExpensesCSV}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
            >
              Uitgaven
            </button>
            <button 
              onClick={exportTimeEntriesCSV}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
            >
              Uren
            </button>
            <button 
              onClick={exportClientsCSV}
              className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium transition-colors"
            >
              Klanten
            </button>
          </div>
        </div>
      </div>

      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6">
        <h3 className="font-semibold text-blue-800 mb-2">💡 Tip: Regelmatig backuppen</h3>
        <p className="text-blue-700 text-sm">
          Je data wordt opgeslagen in je browser (localStorage). Dit betekent dat als je je 
          browserdata wist, je gegevens verloren gaan. Download daarom regelmatig een backup 
          en bewaar deze op een veilige plek.
        </p>
      </div>
    </div>
  )
}
