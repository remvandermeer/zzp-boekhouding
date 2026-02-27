'use client'

import { v4 as uuidv4 } from 'uuid'
import { Client } from './types'
import { getClients, saveClient } from './storage'

// Klanten uit factuuroverzichten 2022-2025
const KNOWN_CLIENTS: Partial<Client>[] = [
  { name: 'TEF', },
  { 
    name: 'Story Auto import-export B.V.', 
    address: 'Hertog Karelweg 21',
    postalCode: '4175LS',
    city: 'Haaften',
  },
  { name: 'Newparts', },
  { name: "B'Scene", },
  { name: 'Freelemon', },
  { name: 'VN', },
  { name: 'BS', },
  { 
    name: 'Action Service & Distributie B.V.',
    address: 'Perenmarkt 15',
    postalCode: '1681 PG',
    city: 'Zwaagdijk-Oost',
  },
  { 
    name: 'Cornelissen Automotive',
  },
  { 
    name: 'VIS aan de Schelde BV',
    address: 'Scheldeplein 4',
    postalCode: '1078 GR',
    city: 'Amsterdam',
  },
  { 
    name: 'Banden XL',
    address: 'Pieter Zeemanweg 188',
    postalCode: '3316 GZ',
    city: 'Dordrecht',
  },
  { name: 'HSB', },
  { name: 'Alcwaerder', },
]

export function seedClients(): number {
  const existingClients = getClients()
  const existingNames = existingClients.map(c => c.name.toLowerCase())
  
  let added = 0
  
  for (const clientData of KNOWN_CLIENTS) {
    if (!existingNames.includes(clientData.name!.toLowerCase())) {
      const client: Client = {
        id: uuidv4(),
        name: clientData.name!,
        email: clientData.email || '',
        phone: clientData.phone || '',
        address: clientData.address || '',
        postalCode: clientData.postalCode || '',
        city: clientData.city || '',
        kvkNumber: clientData.kvkNumber || '',
        vatNumber: clientData.vatNumber || '',
      }
      saveClient(client)
      added++
    }
  }
  
  return added
}
