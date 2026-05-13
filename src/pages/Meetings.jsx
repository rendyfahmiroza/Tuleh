import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { FileText, Plus, Calendar, Users, Search } from 'lucide-react'
import { format } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'

export default function Meetings() {
  const { user } = useAuth()
  const [meetings, setMeetings] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    date: '',
    meeting_type: 'offline',
    location: '',
    zoom_id: '',
    zoom_passcode: '',
    zoom_link: '',
    agenda: '',
  })

  useEffect(() => {
    loadMeetings()
  }, [])

  const loadMeetings = async () => {
    try {
      let query = supabase
        .from('not_meetings')
        .select('*, not_attendances(count)')
        .order('created_at', { ascending: false })

      // Only filter by created_by if user is not admin
      if (user?.role !== 'ADMIN') {
        query = query.eq('created_by', user?.id)
      }

      const { data, error } = await query

      if (error) throw error
      setMeetings(data || [])
    } catch (error) {
      console.error('Error loading meetings:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      const { error } = await supabase.from('not_meetings').insert([{
        ...formData,
        created_by: user?.id
      }])
      if (error) throw error
      setShowCreateModal(false)
      setFormData({ title: '', date: '', meeting_type: 'offline', location: '', zoom_id: '', zoom_passcode: '', zoom_link: '', agenda: '' })
      loadMeetings()
    } catch (error) {
      console.error('Error creating meeting:', error)
      alert('Gagal membuat notulen: ' + error.message)
    }
  }

  const filteredMeetings = meetings.filter((m) =>
    m.title.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notulen Rapat</h1>
          <p className="text-slate-500">Kelola notulen dan presensi rapat</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary">
          <Plus className="h-5 w-5 mr-2" />
          Buat Notulen
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
        <input
          type="text"
          placeholder="Cari notulen..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="input-field pl-12"
        />
      </div>

      {/* Meetings Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
        </div>
      ) : filteredMeetings.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="h-8 w-8 text-slate-400" />
          </div>
          <p className="text-slate-500 mb-4">
            {searchTerm ? 'Tidak ada notulen yang cocok' : 'Belum ada notulen'}
          </p>
          {!searchTerm && (
            <button onClick={() => setShowCreateModal(true)} className="btn-primary">
              <Plus className="h-5 w-5 mr-2" />
              Buat Notulen Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredMeetings.map((meeting) => (
            <Link
              key={meeting.id}
              to={`/meetings/${meeting.id}`}
              className="card card-hover p-6 group"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="p-2 bg-slate-100 rounded-xl group-hover:bg-slate-200 transition-colors">
                  <FileText className="h-5 w-5 text-slate-700" />
                </div>
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">
                  {meeting.not_attendances?.[0]?.count || 0} peserta
                </span>
              </div>
              <h3 className="font-semibold text-slate-900 mb-2 line-clamp-2">{meeting.title}</h3>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Calendar className="h-4 w-4" />
                {format(new Date(meeting.date), 'PP', { locale: idLocale })}
              </div>
              {meeting.location && (
                <div className="flex items-center gap-2 text-sm text-slate-500 mt-1">
                  <span className="text-slate-400">📍</span>
                  {meeting.location}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      {/* Create Meeting Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setShowCreateModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Buat Notulen Baru</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Judul Rapat</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="input-field"
                  placeholder="Masukkan judul rapat"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Tanggal & Waktu</label>
                <input
                  type="datetime-local"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="input-field"
                />
              </div>
              
              {/* Meeting Type Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Tipe Rapat</label>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, meeting_type: 'offline' })}
                    className={`flex-1 py-2 px-4 rounded-xl border-2 transition-colors ${
                      formData.meeting_type === 'offline'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    📍 Ditempat
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, meeting_type: 'zoom' })}
                    className={`flex-1 py-2 px-4 rounded-xl border-2 transition-colors ${
                      formData.meeting_type === 'zoom'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    🎥 Zoom Meeting
                  </button>
                </div>
              </div>

              {/* Zoom Fields */}
              {formData.meeting_type === 'zoom' && (
                <div className="space-y-3 p-4 bg-blue-50 rounded-xl border border-blue-100">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Zoom ID</label>
                    <input
                      type="text"
                      value={formData.zoom_id}
                      onChange={(e) => setFormData({ ...formData, zoom_id: e.target.value })}
                      className="input-field"
                      placeholder="Contoh: 123 456 7890"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Passcode</label>
                    <input
                      type="text"
                      value={formData.zoom_passcode}
                      onChange={(e) => setFormData({ ...formData, zoom_passcode: e.target.value })}
                      className="input-field"
                      placeholder="Masukkan passcode Zoom"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Link Zoom</label>
                    <input
                      type="url"
                      value={formData.zoom_link}
                      onChange={(e) => setFormData({ ...formData, zoom_link: e.target.value })}
                      className="input-field"
                      placeholder="https://zoom.us/j/..."
                    />
                  </div>
                </div>
              )}

              {/* Location Field (for offline meetings) */}
              {formData.meeting_type === 'offline' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Lokasi</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="input-field"
                    placeholder="Masukkan lokasi rapat"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Agenda</label>
                <textarea
                  rows={3}
                  value={formData.agenda}
                  onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
                  className="input-field"
                  placeholder="Masukkan agenda rapat"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1"
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary flex-1">
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
