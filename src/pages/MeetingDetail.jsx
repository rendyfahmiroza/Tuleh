import React, { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import ReactQuill from 'react-quill'
import 'react-quill/dist/quill.snow.css'
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Share2,
  Copy,
  Check,
  Trash2,
  Edit,
  Plus,
  X,
  Loader2,
  Trash2 as TrashIcon,
  Download,
  Video,
  Maximize2,
  Minimize2,
} from 'lucide-react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { exportToDocx } from '../components/ExportMeeting'

export default function MeetingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [meeting, setMeeting] = useState(null)
  const [attendances, setAttendances] = useState([])
  const [shareLinks, setShareLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('details')
  const [showAddAttendance, setShowAddAttendance] = useState(false)
  const [copiedLink, setCopiedLink] = useState(null)
  const [savingNotes, setSavingNotes] = useState(false)
  const [notesSaved, setNotesSaved] = useState(false)
  const notesTimeoutRef = useRef(null)

  const [attendanceForm, setAttendanceForm] = useState({
    name: '',
    nip: '',
    position: '',
    unit: '',
    signature: '',
  })

  // Signature canvas refs
  const canvasRef = useRef(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [hasSignature, setHasSignature] = useState(false)

  useEffect(() => {
    loadMeeting()
  }, [id])

  const loadMeeting = async () => {
    try {
      // Get meeting
      const { data: meetingData, error: meetingError } = await supabase
        .from('not_meetings')
        .select('*')
        .eq('id', id)
        .single()

      if (meetingError) throw meetingError
      setMeeting(meetingData)

      // Get attendances
      const { data: attendancesData } = await supabase
        .from('not_attendances')
        .select('*')
        .eq('meeting_id', id)
        .order('created_at', { ascending: false })

      setAttendances(attendancesData || [])

      // Get share links
      const { data: linksData } = await supabase
        .from('not_share_links')
        .select('*')
        .eq('meeting_id', id)
        .order('created_at', { ascending: false })

      setShareLinks(linksData || [])
    } catch (error) {
      console.error('Error loading meeting:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('Apakah Anda yakin ingin menghapus notulen ini?')) return

    try {
      const { error } = await supabase.from('not_meetings').delete().eq('id', id)
      if (error) throw error
      navigate('/meetings')
    } catch (error) {
      alert('Gagal menghapus: ' + error.message)
    }
  }

  // Debounced notes save
  const handleNotesChange = (newNotes) => {
    setMeeting(prev => ({ ...prev, notes: newNotes }))
    setSavingNotes(true)
    setNotesSaved(false)
    
    if (notesTimeoutRef.current) {
      clearTimeout(notesTimeoutRef.current)
    }
    
    notesTimeoutRef.current = setTimeout(async () => {
      try {
        const { error } = await supabase
          .from('not_meetings')
          .update({ notes: newNotes, updated_at: new Date().toISOString() })
          .eq('id', id)
        
        if (error) throw error
        setNotesSaved(true)
        setTimeout(() => setNotesSaved(false), 2000)
      } catch (err) {
        console.error('Error saving notes:', err)
      } finally {
        setSavingNotes(false)
      }
    }, 1000)
  }

  useEffect(() => {
    return () => {
      if (notesTimeoutRef.current) {
        clearTimeout(notesTimeoutRef.current)
      }
    }
  }, [])

  // Signature canvas functions
  const getCanvasPoint = (e) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY
    return {
      x: (clientX - rect.left) * (canvas.width / rect.width),
      y: (clientY - rect.top) * (canvas.height / rect.height),
    }
  }

  const startDrawing = (e) => {
    e.preventDefault()
    const { x, y } = getCanvasPoint(e)
    const ctx = canvasRef.current.getContext('2d')
    ctx.beginPath()
    ctx.moveTo(x, y)
    setIsDrawing(true)
  }

  const draw = (e) => {
    if (!isDrawing) return
    e.preventDefault()
    const { x, y } = getCanvasPoint(e)
    const ctx = canvasRef.current.getContext('2d')
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.strokeStyle = '#0f172a'
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const stopDrawing = () => {
    if (isDrawing) {
      setIsDrawing(false)
      setHasSignature(true)
      // Save signature to formData
      const dataUrl = canvasRef.current.toDataURL('image/png')
      setAttendanceForm(prev => ({ ...prev, signature: dataUrl }))
    }
  }

  const clearSignature = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasSignature(false)
    setAttendanceForm(prev => ({ ...prev, signature: '' }))
  }

  const handleAddAttendance = async (e) => {
    e.preventDefault()
    
    if (!hasSignature && !attendanceForm.signature) {
      alert('Silakan tanda tangan terlebih dahulu')
      return
    }
    
    try {
      const { error } = await supabase.from('not_attendances').insert([
        {
          meeting_id: id,
          ...attendanceForm,
        },
      ])
      if (error) throw error
      setAttendanceForm({ name: '', nip: '', position: '', unit: '', signature: '' })
      setHasSignature(false)
      setShowAddAttendance(false)
      loadMeeting()
    } catch (error) {
      alert('Gagal menambah peserta: ' + error.message)
    }
  }

  const createShareLink = async () => {
    try {
      const token = crypto.randomUUID()
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      const { error } = await supabase.from('not_share_links').insert([
        {
          meeting_id: id,
          token,
          expires_at: expiresAt.toISOString(),
        },
      ])

      if (error) throw error
      loadMeeting()
    } catch (error) {
      alert('Gagal membuat link: ' + error.message)
    }
  }

  const copyLink = (token) => {
    const url = `${window.location.origin}/attendance/${token}`
    navigator.clipboard.writeText(url)
    setCopiedLink(token)
    setTimeout(() => setCopiedLink(null), 2000)
  }

  const toggleShareLinkStatus = async (linkId, newStatus) => {
    try {
      const { error } = await supabase
        .from('not_share_links')
        .update({ is_active: newStatus })
        .eq('id', linkId)
      
      if (error) throw error
      loadMeeting()
    } catch (error) {
      alert('Gagal mengubah status: ' + error.message)
    }
  }

  const deleteShareLink = async (linkId) => {
    if (!confirm('Yakin ingin menghapus link ini?')) return
    
    try {
      const { error } = await supabase
        .from('not_share_links')
        .delete()
        .eq('id', linkId)
      
      if (error) throw error
      loadMeeting()
    } catch (error) {
      alert('Gagal menghapus link: ' + error.message)
    }
  }

  // Export to DOCX using external component
  const handleExport = () => {
    if (meeting && attendances) {
      exportToDocx(meeting, attendances)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900" />
      </div>
    )
  }

  if (!meeting) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-500">Notulen tidak ditemukan</p>
        <Link to="/meetings" className="btn-primary mt-4 inline-flex">
          Kembali
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/meetings"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{meeting.title}</h1>
            <p className="text-slate-500">
              Dibuat {format(new Date(meeting.created_at), 'PPP', { locale: idLocale })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleExport} 
            className="btn-secondary"
            title="Export"
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </button>
          <button onClick={handleDelete} className="btn-secondary text-red-600 hover:bg-red-50">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex gap-8">
          {[
            { id: 'details', label: 'Detail' },
            { id: 'attendance', label: `Presensi (${attendances.length})` },
            { id: 'share', label: 'Share Link' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'details' && (
        <div className="card p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-100 rounded-xl">
                <Calendar className="h-5 w-5 text-slate-600" />
              </div>
              <div>
                <p className="text-sm text-slate-500">Tanggal</p>
                <p className="font-medium text-slate-900">
                  {format(new Date(meeting.date), 'PPP p', { locale: idLocale })}
                </p>
              </div>
            </div>

            {meeting.meeting_type === 'zoom' ? (
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-xl">
                  <Video className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Platform</p>
                  <p className="font-medium text-slate-900">Zoom Meeting</p>
                  {meeting.zoom_id && (
                    <p className="text-xs text-slate-500">ID: {meeting.zoom_id}</p>
                  )}
                </div>
              </div>
            ) : meeting.location && (
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 rounded-xl">
                  <MapPin className="h-5 w-5 text-slate-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Lokasi</p>
                  <p className="font-medium text-slate-900">{meeting.location}</p>
                </div>
              </div>
            )}
          </div>

          {meeting.agenda && (
            <div>
              <h3 className="text-sm font-medium text-slate-700 mb-2">Agenda</h3>
              <p className="text-slate-600 whitespace-pre-wrap">{meeting.agenda}</p>
            </div>
          )}

          {/* WYSIWYG Notes Editor */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-slate-700">Catatan Notulensi</h3>
              {savingNotes ? (
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Menyimpan...
                </span>
              ) : notesSaved && (
                <span className="text-xs text-emerald-600 flex items-center gap-1">
                  <Check className="h-3 w-3" />
                  Tersimpan
                </span>
              )}
            </div>
            <WysiwygEditor 
              value={meeting.notes || ''} 
              onChange={handleNotesChange}
              placeholder="Tulis catatan notulensi di sini..."
            />
          </div>
        </div>
      )}

      {activeTab === 'attendance' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Daftar Peserta</h2>
            <button onClick={() => setShowAddAttendance(true)} className="btn-primary">
              <Plus className="h-4 w-4 mr-2" />
              Tambah Peserta
            </button>
          </div>

          {attendances.length === 0 ? (
            <div className="card p-8 text-center">
              <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500">Belum ada peserta</p>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <table className="w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">No</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Nama</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">NIP</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Jabatan</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">Unit</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase">TTD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {attendances.map((att, index) => (
                    <tr key={att.id}>
                      <td className="px-4 py-4 text-sm text-slate-500">{index + 1}</td>
                      <td className="px-4 py-4 text-sm font-medium text-slate-900">{att.name}</td>
                      <td className="px-4 py-4 text-sm text-slate-500">{att.nip || '-'}</td>
                      <td className="px-4 py-4 text-sm text-slate-500">{att.position || '-'}</td>
                      <td className="px-4 py-4 text-sm text-slate-500">{att.unit || '-'}</td>
                      <td className="px-4 py-4">
                        <SignatureImage src={att.signature} name={att.name} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'share' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Link Share</h2>
            {/* Hanya tampilkan tombol Buat Link jika belum ada link */}
            {shareLinks.length === 0 && (
              <button onClick={createShareLink} className="btn-primary">
                <Share2 className="h-4 w-4 mr-2" />
                Buat Link
              </button>
            )}
          </div>

          {shareLinks.length === 0 ? (
            <div className="card p-8 text-center">
              <Share2 className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <p className="text-slate-500 mb-2">Belum ada link share</p>
              <p className="text-sm text-slate-400">
                Buat link untuk membagikan form presensi ke peserta
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {shareLinks.map((link) => {
                const isExpired = new Date(link.expires_at) < new Date()
                const shareUrl = `${window.location.origin}/attendance/${link.token}`
                const isOpen = link.is_active

                return (
                  <div
                    key={link.id}
                    className={`card p-4 ${isExpired || !isOpen ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {/* Status Open/Close */}
                          <button
                            onClick={() => toggleShareLinkStatus(link.id, !isOpen)}
                            className={`text-xs px-2 py-0.5 rounded-full font-medium transition-colors ${
                              isOpen
                                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                                : 'bg-red-100 text-red-700 hover:bg-red-200'
                            }`}
                          >
                            {isOpen ? '● Open' : '○ Closed'}
                          </button>
                          <span className="text-xs text-slate-500">
                            Exp: {format(new Date(link.expires_at), 'PP', { locale: idLocale })}
                          </span>
                          {isExpired && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                              Expired
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-mono text-slate-600 truncate">{shareUrl}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          onClick={() => copyLink(link.token)}
                          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
                        >
                          {copiedLink === link.token ? (
                            <Check className="h-5 w-5 text-green-600" />
                          ) : (
                            <Copy className="h-5 w-5" />
                          )}
                        </button>
                        {/* Tombol Hapus Link */}
                        <button
                          onClick={() => deleteShareLink(link.id)}
                          className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                          title="Hapus Link"
                        >
                          <TrashIcon className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Attendance Modal */}
      {showAddAttendance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowAddAttendance(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-slate-900">Tambah Peserta</h2>
              <button
                onClick={() => setShowAddAttendance(false)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddAttendance} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={attendanceForm.name}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, name: e.target.value })}
                  className="input-field"
                  placeholder="Nama peserta"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">NIP</label>
                <input
                  type="text"
                  value={attendanceForm.nip}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, nip: e.target.value })}
                  className="input-field"
                  placeholder="Nomor Induk Pegawai"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Jabatan</label>
                <input
                  type="text"
                  value={attendanceForm.position}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, position: e.target.value })}
                  className="input-field"
                  placeholder="Jabatan"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Unit Kerja</label>
                <input
                  type="text"
                  value={attendanceForm.unit}
                  onChange={(e) => setAttendanceForm({ ...attendanceForm, unit: e.target.value })}
                  className="input-field"
                  placeholder="Unit kerja"
                />
              </div>

              {/* Signature Canvas */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-medium text-slate-700">
                    Tanda Tangan <span className="text-red-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={clearSignature}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-slate-500 hover:text-red-500 transition-colors"
                  >
                    <TrashIcon className="h-3 w-3" />
                    Hapus
                  </button>
                </div>
                <div className="relative border-2 border-dashed border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                  <canvas
                    ref={canvasRef}
                    width={400}
                    height={120}
                    className="w-full h-[120px] cursor-crosshair touch-none"
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                  />
                  {!hasSignature && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span className="text-slate-400 text-sm">Tanda tangan di sini</span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1.5">
                  Tanda tangan wajib diisi
                </p>
              </div>

              <button type="submit" className="btn-primary w-full">
                Simpan
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// Signature Image Component with async loading, skeleton, and preview modal
function SignatureImage({ src, name }) {
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  if (!src) {
    return (
      <span className="text-xs text-slate-400">-</span>
    )
  }

  if (error) {
    return (
      <span className="text-xs text-red-400">Error</span>
    )
  }

  return (
    <>
      <div 
        className="relative w-20 h-10 cursor-pointer hover:opacity-80 transition-opacity"
        onClick={() => setShowPreview(true)}
        title="Klik untuk preview"
      >
        {!loaded && (
          <div className="absolute inset-0 bg-slate-100 rounded animate-pulse" />
        )}
        <img
          src={src}
          alt="Signature"
          className={`w-20 h-10 object-contain rounded border border-slate-200 bg-white transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setLoaded(true)}
          onError={() => setError(true)}
          loading="lazy"
        />
      </div>

      {/* Preview Modal */}
      {showPreview && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80"
          onClick={() => setShowPreview(false)}
        >
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-900">
                Tanda Tangan {name && `- ${name}`}
              </h3>
              <button
                onClick={() => setShowPreview(false)}
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="bg-slate-50 rounded-xl p-4 flex items-center justify-center">
              <img
                src={src}
                alt="Signature Preview"
                className="max-w-full max-h-[300px] object-contain"
              />
            </div>
            <p className="text-sm text-slate-500 mt-4 text-center">
              Klik di luar modal untuk menutup
            </p>
          </div>
        </div>
      )}
    </>
  )
}

// Quill WYSIWYG Editor Component with fullscreen support
function WysiwygEditor({ value, onChange, placeholder }) {
  const [isFullscreen, setIsFullscreen] = React.useState(false)

  const quillModules = {
    toolbar: [
      [{ header: [1, 2, 3, false] }],
      ['bold', 'italic', 'underline', 'strike'],
      [{ list: 'ordered' }, { list: 'bullet' }],
      [{ indent: '-1' }, { indent: '+1' }],
      [{ align: [] }],
      ['link'],
      ['clean'],
    ],
  }

  const quillFormats = [
    'header',
    'bold',
    'italic',
    'underline',
    'strike',
    'list',
    'bullet',
    'indent',
    'align',
    'link',
  ]

  const editorContent = (
    <ReactQuill
      value={value || ''}
      onChange={onChange}
      modules={quillModules}
      formats={quillFormats}
      placeholder={placeholder}
      className={isFullscreen ? 'h-[calc(100vh-140px)]' : 'min-h-[200px]'}
    />
  )

  if (isFullscreen) {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <h3 className="text-lg font-semibold text-slate-900">Edit Notulensi</h3>
          <button
            onClick={() => setIsFullscreen(false)}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-slate-900 text-white rounded-xl hover:bg-slate-800"
          >
            <Minimize2 className="h-4 w-4" />
            Tutup
          </button>
        </div>
        <div className="flex-1 p-4 overflow-auto">
          {editorContent}
        </div>
      </div>
    )
  }

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
      <div className="flex items-center justify-between p-2 border-b border-slate-100 bg-slate-50/50">
        <span className="text-xs text-slate-500 font-medium px-2">Editor Notulensi</span>
        <button
          onClick={() => setIsFullscreen(true)}
          className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition-colors"
          title="Fullscreen"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          Fullscreen
        </button>
      </div>
      <div className="p-2">
        {editorContent}
      </div>
    </div>
  )
}
