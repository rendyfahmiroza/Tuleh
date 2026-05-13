import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'

/**
 * Export meeting data to DOCX format
 * @param {Object} meeting - Meeting data
 * @param {Array} attendances - List of attendances
 */
export function exportToDocx(meeting, attendances) {
  const htmlContent = generateDocxHtml(meeting, attendances)

  const blob = new Blob(['\ufeff', htmlContent], {
    type: 'application/msword'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `Notulensi_${meeting.title.replace(/[^a-zA-Z0-9]/g, '_')}_${format(new Date(meeting.date), 'yyyy-MM-dd', { locale: idLocale })}.doc`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Generate DOCX HTML content
 */
function generateDocxHtml(meeting, attendances) {
  const meetingDate = format(new Date(meeting.date), 'PPP p', { locale: idLocale })
  const printDate = format(new Date(), 'PPP p', { locale: idLocale })
  
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head>
  <meta charset="utf-8">
  <title>Notulensi Rapat - ${escapeXml(meeting.title)}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      font-size: 12pt;
      line-height: 1.5;
    }
    .page-break {
      page-break-before: always;
    }
    h1 {
      font-size: 18pt;
      font-weight: bold;
      text-align: center;
      margin-bottom: 20pt;
    }
    h2 {
      font-size: 14pt;
      font-weight: bold;
      margin-top: 15pt;
      margin-bottom: 10pt;
      border-bottom: 1pt solid #000;
      padding-bottom: 5pt;
    }
    .info-row {
      margin-bottom: 8pt;
    }
    .label {
      font-weight: bold;
      display: inline-block;
      width: 150px;
    }
    .content-box {
      margin: 10pt 0;
      padding: 10pt;
      background: #f5f5f5;
      border: 1px solid #ddd;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10pt;
      font-size: 11pt;
    }
    th, td {
      border: 1px solid #000;
      padding: 6pt;
      text-align: left;
      vertical-align: middle;
    }
    th {
      background: #e8e8e8;
      font-weight: bold;
      text-align: center;
    }
    .signature-cell {
      text-align: center;
    }
    .signature-img {
      width: 60px;
      height: auto;
      max-height: 30px;
    }
    .footer {
      margin-top: 30pt;
      text-align: right;
      font-size: 10pt;
      font-style: italic;
    }
    .zoom-box {
      background: #e8f4fd;
      padding: 10pt;
      margin: 10pt 0;
      border-left: 3pt solid #0066cc;
    }
  </style>
</head>
<body>

<h1>NOTULENSI RAPAT</h1>

<div class="info-row">
  <span class="label">Judul Rapat</span>: ${escapeXml(meeting.title)}
</div>

<div class="info-row">
  <span class="label">Tanggal & Waktu</span>: ${meetingDate}
</div>

<div class="info-row">
  <span class="label">Tempat</span>: ${meeting.meeting_type === 'zoom' ? 'Zoom Meeting' : escapeXml(meeting.location || '-')}
</div>

${meeting.meeting_type === 'zoom' ? `
<div class="zoom-box">
  <div class="info-row"><span class="label">Zoom ID</span>: ${escapeXml(meeting.zoom_id || '-')}</div>
  <div class="info-row"><span class="label">Passcode</span>: ${escapeXml(meeting.zoom_passcode || '-')}</div>
  <div class="info-row"><span class="label">Link Zoom</span>: ${escapeXml(meeting.zoom_link || '-')}</div>
</div>
` : ''}

<h2>Agenda Rapat</h2>
<div class="content-box">
  ${meeting.agenda ? escapeXml(meeting.agenda).replace(/\n/g, '<br>') : '-'}
</div>

<h2>Catatan Notulensi</h2>
<div class="content-box">
  ${meeting.notes ? meeting.notes : '-'}
</div>

<h2>Kesimpulan / Tindak Lanjut</h2>
<div class="content-box">
  ${meeting.conclusion ? escapeXml(meeting.conclusion).replace(/\n/g, '<br>') : '-'}
</div>

<div class="page-break"></div>

<h1>DAFTAR HADIR RAPAT</h1>

<div class="info-row">
  <span class="label">Judul Rapat</span>: ${escapeXml(meeting.title)}
</div>

<div class="info-row">
  <span class="label">Tanggal</span>: ${format(new Date(meeting.date), 'PPP', { locale: idLocale })}
</div>

<div class="info-row">
  <span class="label">Jumlah Peserta</span>: ${attendances.length} orang
</div>

<table>
  <thead>
    <tr>
      <th style="width: 40px;">No</th>
      <th style="width: 150px;">Nama Lengkap</th>
      <th style="width: 100px;">NIP</th>
      <th style="width: 120px;">Jabatan</th>
      <th style="width: 100px;">Unit/Instansi</th>
      <th style="width: 30px;">Tanda Tangan</th>
    </tr>
  </thead>
  <tbody>
    ${attendances.length === 0 ? '<tr><td colspan="6" style="text-align: center;">Belum ada peserta</td></tr>' : ''}
    ${attendances.map((att, i) => `
      <tr>
        <td style="text-align: center;">${i + 1}</td>
        <td>${escapeXml(att.name)}</td>
        <td>${att.nip ? escapeXml(att.nip) : '-'}</td>
        <td>${att.position ? escapeXml(att.position) : '-'}</td>
        <td>${att.unit ? escapeXml(att.unit) : '-'}</td>
        <td class="signature-cell">
          ${att.signature ? `<img src="${att.signature}" width="200" style="width: 200px; height: auto;" />` : '-'}
        </td>
      </tr>
    `).join('')}
  </tbody>
</table>

<div class="footer">
  <p>Dicetak pada: ${printDate}</p>
</div>

</body>
</html>`
}

/**
 * Escape XML special characters
 */
function escapeXml(text) {
  if (!text) return ''
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
