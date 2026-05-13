import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { FileText, Users, Calendar, ArrowRight, Plus } from 'lucide-react'
import { format } from 'date-fns'

export default function Dashboard() {
  const [stats, setStats] = useState({ meetings: 0, attendances: 0 })
  const [recentMeetings, setRecentMeetings] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadDashboard()
  }, [])

  const loadDashboard = async () => {
    try {
      // Get meetings count
      const { count: meetingsCount } = await supabase
        .from('not_meetings')
        .select('*', { count: 'exact', head: true })

      // Get attendances count
      const { count: attendancesCount } = await supabase
        .from('not_attendances')
        .select('*', { count: 'exact', head: true })

      setStats({
        meetings: meetingsCount || 0,
        attendances: attendancesCount || 0,
      })

      // Get recent meetings (filtered by user)
      const { data: meetings } = await supabase
        .from('not_meetings')
        .select('*, not_attendances(count)')
        .eq('created_by', user?.id)
        .order('created_at', { ascending: false })
        .limit(5)

      setRecentMeetings(meetings || [])
    } catch (error) {
      console.error('Error loading dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500">Ringkasan aktivitas notulen dan presensi</p>
        </div>
        <Link to="/meetings" className="btn-primary">
          <Plus className="h-5 w-5 mr-2" />
          Buat Notulen
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-slate-100 rounded-xl">
              <FileText className="h-6 w-6 text-slate-700" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Notulen</p>
              <p className="text-2xl font-bold text-slate-900">{stats.meetings}</p>
            </div>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary-50 rounded-xl">
              <Users className="h-6 w-6 text-primary-600" />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Presensi</p>
              <p className="text-2xl font-bold text-slate-900">{stats.attendances}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Meetings */}
      <div className="card">
        <div className="flex items-center justify-between p-6 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-900">Notulen Terbaru</h2>
          <Link
            to="/meetings"
            className="text-sm text-primary-600 font-medium hover:text-primary-700 flex items-center"
          >
            Lihat Semua
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </div>

        {recentMeetings.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="h-8 w-8 text-slate-400" />
            </div>
            <p className="text-slate-500 mb-4">Belum ada notulen</p>
            <Link to="/meetings" className="btn-primary">
              <Plus className="h-5 w-5 mr-2" />
              Buat Notulen Pertama
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentMeetings.map((meeting) => (
              <Link
                key={meeting.id}
                to={`/meetings/${meeting.id}`}
                className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-slate-100 rounded-lg">
                    <Calendar className="h-5 w-5 text-slate-600" />
                  </div>
                  <div>
                    <h3 className="font-medium text-slate-900">{meeting.title}</h3>
                    <p className="text-sm text-slate-500">
                      {format(new Date(meeting.date), 'PPP')} • {meeting.not_attendances?.[0]?.count || 0} peserta
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
