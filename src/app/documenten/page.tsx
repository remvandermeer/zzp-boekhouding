'use client'

import { useState } from 'react'
import { Folder, FolderOpen, FileText, Image, Download, Trash2, Eye } from 'lucide-react'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'
import Button from '@/components/Button'
import Modal from '@/components/Modal'
import { useDocuments, Document } from '@/hooks/useSupabase'

const MONTHS = [
  'Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni',
  'Juli', 'Augustus', 'September', 'Oktober', 'November', 'December'
]

export default function DocumentenPage() {
  const { data: documents, loading, remove } = useDocuments()
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null)
  const [selectedType, setSelectedType] = useState<'all' | 'bon' | 'factuur'>('all')
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null)

  if (loading) {
    return <div className="text-center py-8">Laden...</div>
  }

  // Get unique years from documents
  const years = [...new Set(documents.map(d => d.year))].sort((a, b) => b - a)
  if (years.length === 0) years.push(new Date().getFullYear())

  // Filter documents
  const filteredDocs = documents.filter(doc => {
    if (doc.year !== selectedYear) return false
    if (selectedMonth !== null && doc.month !== selectedMonth) return false
    if (selectedType !== 'all' && doc.type !== selectedType) return false
    return true
  })

  // Group by month
  const docsByMonth: Record<number, Document[]> = {}
  filteredDocs.forEach(doc => {
    if (!docsByMonth[doc.month]) docsByMonth[doc.month] = []
    docsByMonth[doc.month].push(doc)
  })

  // Count docs per month for the folder view
  const countByMonth = (month: number) => {
    return documents.filter(d => 
      d.year === selectedYear && 
      d.month === month &&
      (selectedType === 'all' || d.type === selectedType)
    ).length
  }

  const handleDelete = async (id: string) => {
    if (confirm('Weet je zeker dat je dit document wilt verwijderen?')) {
      await remove(id)
    }
  }

  const handleDownload = (doc: Document) => {
    const link = document.createElement('a')
    link.href = doc.fileData
    link.download = doc.name
    link.click()
  }

  const getFileIcon = (fileType: string) => {
    if (fileType?.startsWith('image/')) return <Image size={20} className="text-blue-500" />
    return <FileText size={20} className="text-red-500" />
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Documenten</h1>
        <div className="flex gap-2">
          <select
            value={selectedYear}
            onChange={e => { setSelectedYear(parseInt(e.target.value)); setSelectedMonth(null); }}
            className="border border-gray-300 rounded-lg px-3 py-2"
          >
            {years.map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          <select
            value={selectedType}
            onChange={e => setSelectedType(e.target.value as 'all' | 'bon' | 'factuur')}
            className="border border-gray-300 rounded-lg px-3 py-2"
          >
            <option value="all">Alle documenten</option>
            <option value="bon">Bonnen</option>
            <option value="factuur">Facturen</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Folder structure */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h2 className="font-semibold mb-4 flex items-center gap-2">
            <FolderOpen size={20} className="text-yellow-500" />
            {selectedYear}
          </h2>
          <div className="space-y-1">
            <button
              onClick={() => setSelectedMonth(null)}
              className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between ${
                selectedMonth === null ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'
              }`}
            >
              <span className="flex items-center gap-2">
                <Folder size={18} className="text-yellow-500" />
                Alle maanden
              </span>
              <span className="text-sm text-gray-500">{documents.filter(d => d.year === selectedYear).length}</span>
            </button>
            {MONTHS.map((month, index) => {
              const count = countByMonth(index + 1)
              return (
                <button
                  key={month}
                  onClick={() => setSelectedMonth(index + 1)}
                  className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between ${
                    selectedMonth === index + 1 ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Folder size={18} className={count > 0 ? 'text-yellow-500' : 'text-gray-300'} />
                    {String(index + 1).padStart(2, '0')} - {month}
                  </span>
                  {count > 0 && (
                    <span className="text-sm text-gray-500">{count}</span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Document list */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow-sm border border-gray-100 p-4">
          <h2 className="font-semibold mb-4">
            {selectedMonth ? `${MONTHS[selectedMonth - 1]} ${selectedYear}` : `Alle documenten ${selectedYear}`}
            {selectedType !== 'all' && ` - ${selectedType === 'bon' ? 'Bonnen' : 'Facturen'}`}
          </h2>

          {filteredDocs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Folder size={48} className="mx-auto mb-4 text-gray-300" />
              <p>Geen documenten gevonden</p>
              <p className="text-sm mt-1">Documenten worden automatisch toegevoegd als je bonnen uploadt bij uitgaven of facturen aanmaakt.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {Object.entries(docsByMonth)
                .sort(([a], [b]) => parseInt(b) - parseInt(a))
                .map(([month, docs]) => (
                  <div key={month}>
                    {selectedMonth === null && (
                      <h3 className="text-sm font-medium text-gray-500 mt-4 mb-2">
                        {MONTHS[parseInt(month) - 1]}
                      </h3>
                    )}
                    {docs.map(doc => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 border border-gray-100"
                      >
                        <div className="flex items-center gap-3">
                          {getFileIcon(doc.fileType)}
                          <div>
                            <p className="font-medium">{doc.name}</p>
                            <p className="text-sm text-gray-500">
                              {format(new Date(doc.date), 'd MMM yyyy', { locale: nl })}
                              {' · '}
                              <span className={`px-2 py-0.5 rounded text-xs ${
                                doc.type === 'bon' ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                              }`}>
                                {doc.type === 'bon' ? 'Bon' : 'Factuur'}
                              </span>
                              {doc.description && ` · ${doc.description}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setPreviewDoc(doc)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                            title="Bekijken"
                          >
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={() => handleDownload(doc)}
                            className="p-2 text-gray-600 hover:bg-gray-100 rounded"
                            title="Downloaden"
                          >
                            <Download size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                            title="Verwijderen"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      <Modal
        isOpen={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.name || 'Document'}
      >
        {previewDoc && (
          <div className="max-h-[70vh] overflow-auto">
            {previewDoc.fileType?.startsWith('image/') ? (
              <img src={previewDoc.fileData} alt={previewDoc.name} className="max-w-full" />
            ) : (
              <iframe
                src={previewDoc.fileData}
                className="w-full h-[60vh]"
                title={previewDoc.name}
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
