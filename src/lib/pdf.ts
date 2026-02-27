'use client'

import { Invoice, BusinessSettings, Client } from './types'
import { format } from 'date-fns'
import { nl } from 'date-fns/locale'

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('nl-NL', {
    style: 'currency',
    currency: 'EUR',
  }).format(amount)
}

export function generateInvoicePDF(
  invoice: Invoice,
  settings: BusinessSettings,
  client?: Client
): void {
  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    alert('Pop-up geblokkeerd. Sta pop-ups toe om de factuur te downloaden.')
    return
  }

  const invoiceLines = invoice.lines && invoice.lines.length > 0 
    ? invoice.lines 
    : [{ description: invoice.description, quantity: 1, unitPrice: invoice.amount, vatRate: invoice.vatRate, total: invoice.amount }]

  const html = `
<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <title>Factuur ${invoice.number}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { 
      height: 100%;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      font-size: 12px;
      line-height: 1.5;
      color: #1a1a1a;
      background: #888;
    }
    .page {
      width: 210mm;
      min-height: 297mm;
      margin: 0 auto;
      background: white;
      display: flex;
      flex-direction: column;
    }
    
    /* Header - zwart met logo en bedrijfsinfo */
    .header {
      background: #1a1a1a;
      padding: 40px 50px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .logo-section {
      flex: 1;
    }
    .logo { 
      max-height: 60px; 
      max-width: 180px;
      filter: brightness(0) invert(1);
    }
    .company-name-header { 
      font-size: 32px; 
      font-weight: 700; 
      color: white;
      letter-spacing: 2px;
    }
    .tagline { 
      font-size: 10px; 
      letter-spacing: 1px; 
      color: #888; 
      margin-top: 8px;
    }
    .company-info {
      text-align: right;
      color: #ccc;
      font-size: 11px;
      line-height: 1.8;
    }
    .company-info .name {
      font-weight: 600;
      font-size: 14px;
      color: white;
      margin-bottom: 8px;
    }
    
    /* Tabel sectie - wit */
    .content {
      flex: 1;
      padding: 0 50px;
      background: white;
    }
    .table-header {
      display: grid;
      grid-template-columns: 2fr 0.8fr 1fr 0.8fr 1fr;
      padding: 20px 0;
      border-bottom: 1px solid #1a1a1a;
      font-size: 10px;
      font-weight: 500;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #1a1a1a;
    }
    .table-header span:not(:first-child) {
      text-align: right;
    }
    .table-rows {
      background: white;
    }
    .table-row {
      display: grid;
      grid-template-columns: 2fr 0.8fr 1fr 0.8fr 1fr;
      padding: 24px 0;
      border-bottom: 1px solid #eee;
      font-size: 12px;
      color: #333;
    }
    .table-row span:not(:first-child) {
      text-align: right;
    }
    .table-row .desc {
      color: #1a1a1a;
      font-weight: 400;
    }
    
    /* Footer - zwart met details en totaal */
    .footer {
      background: #1a1a1a;
      padding: 40px 50px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 40px;
    }
    .footer-left {
      color: white;
    }
    .footer-left h4 {
      font-size: 11px;
      font-weight: 400;
      color: #888;
      margin-bottom: 16px;
      text-decoration: underline;
    }
    .footer-left p {
      font-size: 11px;
      color: #ccc;
      line-height: 1.8;
    }
    .footer-right {
      text-align: right;
      color: white;
    }
    .footer-right .label {
      font-size: 11px;
      letter-spacing: 2px;
      color: #888;
      text-transform: uppercase;
      margin-bottom: 8px;
    }
    .footer-right .sublabel {
      font-size: 10px;
      color: #888;
      margin-bottom: 4px;
    }
    .footer-right .amount {
      font-size: 42px;
      font-weight: 700;
      color: white;
      letter-spacing: -1px;
      margin: 8px 0;
    }
    .footer-right .due-date {
      font-size: 10px;
      color: #888;
    }
    
    @media print {
      html, body { background: white; }
      .page { 
        width: 100%;
        margin: 0;
        box-shadow: none;
      }
      .no-print { display: none !important; }
    }
    @media screen {
      .page {
        box-shadow: 0 0 30px rgba(0,0,0,0.3);
        margin: 20px auto;
      }
    }
  </style>
</head>
<body>
  <div class="no-print" style="padding: 15px; background: #1a1a1a; text-align: center; position: fixed; top: 0; left: 0; right: 0; z-index: 100;">
    <button onclick="window.print()" style="padding: 10px 24px; background: white; color: #1a1a1a; border: none; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 13px;">
      Opslaan als PDF
    </button>
  </div>
  <div style="height: 60px;" class="no-print"></div>

  <div class="page">
    <div class="header">
      <div class="logo-section">
        ${settings.logo ? `<img src="${settings.logo}" alt="Logo" class="logo">` : `<div class="company-name-header">${settings.companyName || ''}</div>`}
        ${settings.tagline ? `<div class="tagline">✦ ${settings.tagline.toLowerCase().replace(/•/g, ' · ')}</div>` : ''}
      </div>
      <div class="company-info">
        <div class="name">${settings.companyName || ''}</div>
        ${settings.address ? `${settings.address}<br>` : ''}
        ${settings.postalCode || settings.city ? `${settings.postalCode} ${settings.city}<br><br>` : ''}
        ${settings.email ? `${settings.email}<br>` : ''}
        ${settings.website ? `${settings.website}<br>` : ''}
        ${settings.phone ? `${settings.phone}<br><br>` : ''}
        ${settings.iban ? `${settings.iban}<br>` : ''}
        ${settings.kvkNumber ? `KvK ${settings.kvkNumber}<br>` : ''}
        ${settings.vatNumber ? `BTW ${settings.vatNumber}` : ''}
      </div>
    </div>
    
    <div class="content">
      <div class="table-header">
        <span>BESCHRIJVING</span>
        <span>AANTAL</span>
        <span>PRIJS</span>
        <span>BTW</span>
        <span>TOTAAL</span>
      </div>
      <div class="table-rows">
        ${invoiceLines.map(line => `
        <div class="table-row">
          <span class="desc">${line.description}</span>
          <span>${line.quantity}</span>
          <span>${formatCurrency(line.unitPrice)}</span>
          <span>${line.vatRate}%</span>
          <span>${formatCurrency(line.total)}</span>
        </div>
        `).join('')}
      </div>
    </div>

    <div class="footer">
      <div class="footer-left">
        <h4>Factuur details:</h4>
        <p>
          Factuurnummer: ${invoice.number}<br>
          Factuurdatum: ${format(new Date(invoice.date), 'd-M-yyyy', { locale: nl })}<br>
          ${invoice.subject ? `Betreft: ${invoice.subject}<br>` : ''}
          <br>
          ${client?.name || invoice.client}<br>
          ${client?.address ? `${client.address}<br>` : ''}
          ${client?.postalCode || client?.city ? `${client.postalCode} ${client.city}<br>` : ''}
          <br>
          Betaling: ${settings.iban || ''}<br>
          t.n.v. ${settings.companyName || ''}<br>
          o.v.v. ${invoice.number}
        </p>
        <p style="margin-top: 16px; font-size: 9px; color: #666;">
          Op al onze leveringen en diensten zijn onze algemene voorwaarden van toepassing.<br>
          Gedeponeerd bij de KvK onder nummer ${settings.kvkNumber || ''}.
        </p>
      </div>
      <div class="footer-right">
        <div class="label">TOTAAL</div>
        <div class="sublabel">inc. BTW</div>
        <div class="amount">${formatCurrency(invoice.total)}</div>
        ${invoice.dueDate ? `<div class="due-date">te betalen voor : ${format(new Date(invoice.dueDate), 'd-M-yyyy', { locale: nl })}</div>` : ''}
      </div>
    </div>
  </div>
</body>
</html>
  `

  printWindow.document.write(html)
  printWindow.document.close()
}
