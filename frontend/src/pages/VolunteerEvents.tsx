// =====================================================================
// NEW FILE: frontend/src/pages/VolunteerEvents.tsx
// =====================================================================

import { useEffect, useState } from "react";
import { eventsAPI } from "@/services/api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

const PROBLEM_TYPES = [
  "Anxiety", "Depression", "Stress", "Loneliness", "Grief",
  "Self-harm", "Addiction", "Family issues", "Academic pressure", "General wellbeing",
];

const initialForm = {
  title: "",
  description: "",
  problemTypes: [] as string[],
  address: "",
  googleMapsLink: "",
  eventDate: "",
  estimatedCount: "",
};

export default function VolunteerEvents() {
  const [events, setEvents] = useState<any[]>([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [attendanceInput, setAttendanceInput] = useState("");
  const [submittingAttendance, setSubmittingAttendance] = useState(false);

  const fetchMyEvents = async () => {
    try {
      const res = await eventsAPI.getMyEvents();
      setEvents(res.events || []);
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => {
    fetchMyEvents();
  }, []);

  const handleProblemToggle = (p: string) => {
    setForm((f) => ({
      ...f,
      problemTypes: f.problemTypes.includes(p)
        ? f.problemTypes.filter((x) => x !== p)
        : [...f.problemTypes, p],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await eventsAPI.createEvent({
        ...form,
        estimatedCount: parseInt(form.estimatedCount),
      });
      setSuccess("Event created successfully!");
      setForm(initialForm);
      setShowForm(false);
      fetchMyEvents();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleViewAnalytics = async (event: any) => {
    setSelectedEvent(event);
    setAnalytics(null);
    setAttendanceInput("");
    try {
      const res = await eventsAPI.getEventAnalytics(event.id);
      setAnalytics(res.analytics);
    } catch (e: any) {
      setError(e.message);
    }
  };

  const handleSubmitAttendance = async () => {
    if (!selectedEvent || !attendanceInput) return;
    setSubmittingAttendance(true);
    try {
      await eventsAPI.submitAttendance(selectedEvent.id, parseInt(attendanceInput));
      setSuccess("Attendance submitted!");
      const res = await eventsAPI.getEventAnalytics(selectedEvent.id);
      setAnalytics(res.analytics);
      fetchMyEvents();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmittingAttendance(false);
    }
  };

  const chartData = selectedEvent && analytics
    ? [
        {
          name: selectedEvent.title.slice(0, 20),
          Estimated: analytics.estimatedCount,
          Actual: analytics.actualCount ?? 0,
        },
      ]
    : [];

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Social Awareness Events</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition"
        >
          {showForm ? "Cancel" : "+ Create Event"}
        </button>
      </div>

      {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}
      {success && <div className="bg-green-100 text-green-700 p-3 rounded mb-4">{success}</div>}

      {/* Create Event Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-6 mb-8 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-gray-700">New Event Details</h2>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Title *</label>
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
              placeholder="Event title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Description *</label>
            <textarea
              className="w-full border rounded-lg px-3 py-2 text-sm"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
              placeholder="What is this event about?"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-2">Helpful for (select all that apply) *</label>
            <div className="flex flex-wrap gap-2">
              {PROBLEM_TYPES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handleProblemToggle(p)}
                  className={`px-3 py-1 rounded-full text-xs border transition ${
                    form.problemTypes.includes(p)
                      ? "bg-purple-600 text-white border-purple-600"
                      : "bg-white text-gray-600 border-gray-300"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">Address *</label>
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              required
              placeholder="Full venue address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1">
              Google Maps Link <span className="text-gray-400">(optional)</span>
            </label>
            <input
              className="w-full border rounded-lg px-3 py-2 text-sm"
              value={form.googleMapsLink}
              onChange={(e) => setForm({ ...form, googleMapsLink: e.target.value })}
              placeholder="https://maps.google.com/..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Date & Time *</label>
              <input
                type="datetime-local"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                required
              />
              <p className="text-xs text-gray-400 mt-1">Must be at least 4 days from today</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Estimated Attendees *</label>
              <input
                type="number"
                min="1"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={form.estimatedCount}
                onChange={(e) => setForm({ ...form, estimatedCount: e.target.value })}
                required
                placeholder="e.g. 50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || form.problemTypes.length === 0}
            className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 transition"
          >
            {loading ? "Creating..." : "Create Event"}
          </button>
        </form>
      )}

      {/* My Events List */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-700">My Events</h2>
        {events.length === 0 && (
          <p className="text-gray-400 text-sm">No events created yet.</p>
        )}
        {events.map((event) => (
          <div key={event.id} className="bg-white border rounded-xl p-5 shadow-sm">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-800">{event.title}</h3>
                <p className="text-sm text-gray-500 mt-1">{event.description}</p>
                <p className="text-xs text-gray-400 mt-2">
                  📅 {new Date(event.eventDate).toLocaleString()} &nbsp;|&nbsp;
                  📍 {event.address}
                </p>
                {event.googleMapsLink && (
                  <a href={event.googleMapsLink} target="_blank" rel="noopener noreferrer"
                    className="text-xs text-blue-500 underline mt-1 inline-block">
                    View on Google Maps
                  </a>
                )}
                <div className="flex gap-2 mt-2 flex-wrap">
                  {event.problemTypes.map((p: string) => (
                    <span key={p} className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">{p}</span>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Estimated: <strong>{event.estimatedCount}</strong>
                  {event.actualCount !== null && event.actualCount !== undefined && (
                    <> &nbsp;| Actual: <strong>{event.actualCount}</strong></>
                  )}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                event.status === 'completed' ? 'bg-green-100 text-green-700' :
                event.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                'bg-blue-100 text-blue-700'
              }`}>
                {event.status}
              </span>
            </div>

            <button
              onClick={() => handleViewAnalytics(event)}
              className="mt-3 text-sm text-purple-600 underline hover:text-purple-800"
            >
              View Analytics
            </button>
          </div>
        ))}
      </div>

      {/* Analytics Panel */}
      {selectedEvent && (
        <div className="mt-8 bg-white border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">
            Analytics: {selectedEvent.title}
          </h2>

          {analytics ? (
            <>
              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="bg-purple-50 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-purple-700">{analytics.estimatedCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Estimated</p>
                </div>
                <div className="bg-green-50 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-green-700">
                    {analytics.actualCount ?? "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Actual</p>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-blue-700">
                    {analytics.attendanceRate !== null ? `${analytics.attendanceRate}%` : "—"}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Attendance Rate</p>
                </div>
              </div>

              {analytics.actualCount !== null && (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="Estimated" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Actual" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}

              {/* Submit attendance if event is past and not yet submitted */}
              {analytics.actualCount === null && analytics.actualCount !== 0 &&
                new Date(selectedEvent.eventDate) < new Date() && (
                <div className="mt-4 flex gap-3 items-center">
                  <input
                    type="number"
                    min="0"
                    className="border rounded-lg px-3 py-2 text-sm w-40"
                    placeholder="Actual attendees"
                    value={attendanceInput}
                    onChange={(e) => setAttendanceInput(e.target.value)}
                  />
                  <button
                    onClick={handleSubmitAttendance}
                    disabled={submittingAttendance || !attendanceInput}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
                  >
                    {submittingAttendance ? "Submitting..." : "Submit Attendance"}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="text-gray-400 text-sm">Loading analytics...</p>
          )}
        </div>
      )}
    </div>
  );
}