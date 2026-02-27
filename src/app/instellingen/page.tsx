'use client'

import { useState, useEffect } from 'react'
import { Save, Upload } from 'lucide-react'
import Button from '@/components/Button'
import { BusinessSettings } from '@/lib/types'
import { useSettings } from '@/hooks/useSupabase'

export default function InstellingenPage() {
  const { settings: loadedSettings, loading, save: saveSettings } = useSettings()
  const [settings, setSettings] = useState<BusinessSettings>({
    companyName: '',
    address: '',
    postalCode: '',
    city: '',
    phone: '',
    email: '',
    kvkNumber: '',
    vatNumber: '',
    iban: '',
    logo: '',
    website: '',
    paymentTermDays: 14,
    tagline: '',
    termsAndConditions: '',
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (loadedSettings) {
      setSettings({
        companyName: loadedSettings.companyName || '',
        address: loadedSettings.address || '',
        postalCode: loadedSettings.postalCode || '',
        city: loadedSettings.city || '',
        phone: loadedSettings.phone || '',
        email: loadedSettings.email || '',
        kvkNumber: loadedSettings.kvkNumber || '',
        vatNumber: loadedSettings.vatNumber || '',
        iban: loadedSettings.iban || '',
        logo: loadedSettings.logo || '',
        website: loadedSettings.website || '',
        paymentTermDays: loadedSettings.paymentTermDays || 14,
        tagline: loadedSettings.tagline || '',
        termsAndConditions: loadedSettings.termsAndConditions || '',
      })
    }
  }, [loadedSettings])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await saveSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 3000)
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setSettings({ ...settings, logo: reader.result as string })
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Instellingen</h1>

      <form onSubmit={handleSubmit} className="max-w-2xl">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Bedrijfsgegevens</h2>
          <p className="text-sm text-gray-500 mb-4">
            Deze gegevens worden gebruikt op je facturen.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bedrijfsnaam
              </label>
              <input
                type="text"
                value={settings.companyName}
                onChange={e => setSettings({ ...settings, companyName: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Jouw Bedrijf"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Adres
              </label>
              <input
                type="text"
                value={settings.address}
                onChange={e => setSettings({ ...settings, address: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Straatnaam 123"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Postcode
                </label>
                <input
                  type="text"
                  value={settings.postalCode}
                  onChange={e => setSettings({ ...settings, postalCode: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="1234 AB"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Plaats
                </label>
                <input
                  type="text"
                  value={settings.city}
                  onChange={e => setSettings({ ...settings, city: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Amsterdam"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Telefoon
                </label>
                <input
                  type="tel"
                  value={settings.phone}
                  onChange={e => setSettings({ ...settings, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="06-12345678"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  value={settings.email}
                  onChange={e => setSettings({ ...settings, email: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="info@jouwbedrijf.nl"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Website
              </label>
              <input
                type="text"
                value={settings.website || ''}
                onChange={e => setSettings({ ...settings, website: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="www.jouwbedrijf.nl"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tagline / Diensten
              </label>
              <input
                type="text"
                value={settings.tagline || ''}
                onChange={e => setSettings({ ...settings, tagline: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="bijv. 3D MODELS • GRAPHIC DESIGN • EDITING"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Fiscale gegevens</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  KVK-nummer
                </label>
                <input
                  type="text"
                  value={settings.kvkNumber}
                  onChange={e => setSettings({ ...settings, kvkNumber: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="12345678"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  BTW-nummer
                </label>
                <input
                  type="text"
                  value={settings.vatNumber}
                  onChange={e => setSettings({ ...settings, vatNumber: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="NL123456789B01"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                IBAN
              </label>
              <input
                type="text"
                value={settings.iban}
                onChange={e => setSettings({ ...settings, iban: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="NL12 ABCD 0123 4567 89"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Factuur instellingen</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Betalingstermijn (dagen)
              </label>
              <input
                type="number"
                min="1"
                value={settings.paymentTermDays}
                onChange={e => setSettings({ ...settings, paymentTermDays: parseInt(e.target.value) || 14 })}
                className="w-32 border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <p className="text-sm text-gray-500 mt-1">Aantal dagen tot de vervaldatum van facturen</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Logo</h2>
          <p className="text-sm text-gray-500 mb-4">
            Upload je bedrijfslogo voor op facturen.
          </p>

          <div className="flex items-center gap-4">
            {settings.logo ? (
              <div className="relative">
                <img
                  src={settings.logo}
                  alt="Logo"
                  className="h-20 w-auto rounded border border-gray-200"
                />
                <button
                  type="button"
                  onClick={() => setSettings({ ...settings, logo: '' })}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs"
                >
                  ×
                </button>
              </div>
            ) : (
              <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                <Upload size={18} />
                <span>Upload logo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Algemene Voorwaarden</h2>
          <p className="text-sm text-gray-500 mb-4">
            Deze voorwaarden worden vermeld op offertes en facturen.
          </p>

          <div>
            <textarea
              value={settings.termsAndConditions || ''}
              onChange={e => setSettings({ ...settings, termsAndConditions: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
              rows={12}
              placeholder="Voer hier je algemene voorwaarden in..."
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Button type="submit">
            <Save size={18} className="inline mr-1" />
            Opslaan
          </Button>
          {saved && (
            <span className="text-green-600 font-medium">
              ✓ Instellingen opgeslagen
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
