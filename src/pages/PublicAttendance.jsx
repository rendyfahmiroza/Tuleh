import { useEffect, useState, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Calendar, MapPin, FileText, Check, Loader2, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'

export default function PublicAttendance() {
  const { token } = useParams()
  const [meeting, setMeeting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [formData, setFormData] = useState({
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
  }, [token])

  const loadMeeting = async () => {
    try {
      // Get share link - check if active and not expired
      const { data: linkData, error: linkError } = await supabase
        .from('not_share_links')
        .select('*, meeting:not_meetings(*)')
        .eq('token', token)
        .single()

      if (linkError || !linkData) {
        setError('Link tidak valid')
        setLoading(false)
        return
      }

      // Check if link is closed (is_active = false)
      if (!linkData.is_active) {
        setError('Link presensi sudah ditutup oleh admin')
        setLoading(false)
        return
      }

      // Check if link is expired
      if (new Date(linkData.expires_at) < new Date()) {
        setError('Link sudah kadaluarsa')
        setLoading(false)
        return
      }

      setMeeting(linkData.meeting)
    } catch (err) {
      setError('Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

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
      setFormData(prev => ({ ...prev, signature: dataUrl }))
    }
  }

  const clearSignature = () => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    setHasSignature(false)
    setFormData(prev => ({ ...prev, signature: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!hasSignature && !formData.signature) {
      setError('Silakan tanda tangan terlebih dahulu')
      return
    }
    
    setSubmitting(true)
    setError('')

    try {
      const { error } = await supabase.from('not_attendances').insert([
        {
          meeting_id: meeting.id,
          ...formData,
        },
      ])

      if (error) throw error
      setSuccess(true)
    } catch (err) {
      setError('Gagal menyimpan presensi: ' + err.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-slate-900" />
      </div>
    )
  }

  if (error && !meeting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="card p-8 text-center max-w-md">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-2xl">⚠️</span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900 mb-2">Link Tidak Valid</h1>
          <p className="text-slate-500">{error}</p>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <div className="card p-8 text-center max-w-md">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8 text-green-600" />
          </div>
          <h1 className="text-xl font-semibold text-slate-900 mb-2">Presensi Berhasil!</h1>
          <p className="text-slate-500 mb-6">Terima kasih telah mengisi presensi.</p>
          <button
            onClick={() => {
              setSuccess(false)
              setFormData({ name: '', nip: '', position: '', unit: '', signature: '' })
              setHasSignature(false)
              clearSignature()
            }}
            className="btn-primary"
          >
            Isi Presensi Lain
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Meeting Info */}
        <div className="card p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-slate-900 rounded-xl">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">{meeting.title}</h1>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3 text-slate-600">
              <Calendar className="h-5 w-5 text-slate-400" />
              <span>{format(new Date(meeting.date), 'PPP p', { locale: idLocale })}</span>
            </div>
            {meeting.location && (
              <div className="flex items-center gap-3 text-slate-600">
                <MapPin className="h-5 w-5 text-slate-400" />
                <span>{meeting.location}</span>
              </div>
            )}
          </div>

          {meeting.agenda && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <p className="text-sm text-slate-500 mb-1">Agenda:</p>
              <p className="text-slate-700">{meeting.agenda}</p>
            </div>
          )}
        </div>

        {/* Form */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-6">Form Presensi</h2>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Nama Lengkap <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="input-field"
                placeholder="Masukkan nama lengkap"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">NIP</label>
                <input
                  type="text"
                  value={formData.nip}
                  onChange={(e) => setFormData({ ...formData, nip: e.target.value })}
                  className="input-field"
                  placeholder="Nomor Induk Pegawai"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Jabatan</label>
                <input
                  type="text"
                  value={formData.position}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                  className="input-field"
                  placeholder="Jabatan"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Unit Kerja</label>
              <input
                type="text"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                className="input-field"
                placeholder="Unit kerja/instansi"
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
                  <Trash2 className="h-3 w-3" />
                  Hapus
                </button>
              </div>
              <div className="relative border-2 border-dashed border-slate-300 rounded-xl overflow-hidden bg-slate-50">
                <canvas
                  ref={canvasRef}
                  width={600}
                  height={150}
                  className="w-full h-[150px] cursor-crosshair touch-none"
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
                Tanda tangan wajib diisi untuk mengkonfirmasi kehadiran
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full mt-2"
            >
              {submitting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                'Simpan Presensi'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-400 mt-8">
          Powered by Tuleh
        </p>
      </div>
    </div>
  )
}
