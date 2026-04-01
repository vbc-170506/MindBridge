// =====================================================================
// NEW FILE: frontend/src/pages/UpcomingEvents.tsx
// =====================================================================

import { useEffect, useState } from "react";
import { eventsAPI } from "@/services/api";

export default function UpcomingEvents() {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await eventsAPI.getUpcomingEvents();
        setEvents(res.events || []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) return <div className="p-6 text-gray-400">Loading events...</div>;

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-2">Upcoming Awareness Events</h1>
      <p className="text-sm text-gray-500 mb-6">
        Join a free offline session near you, hosted by our volunteers.
      </p>

      {error && <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>}

      {events.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">📅</p>
          <p>No upcoming events right now. Check back soon!</p>
        </div>
      )}

      <div className="space-y-5">
        {events.map((event) => (
          <div key={event.id} className="bg-white border rounded-xl p-5 shadow-sm hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-gray-800">{event.title}</h2>
                <p className="text-sm text-gray-500 mt-1">{event.description}</p>

                <div className="mt-3 space-y-1 text-sm text-gray-600">
                  <p>📅 <strong>{new Date(event.eventDate).toLocaleDateString("en-IN", {
                    weekday: "long", year: "numeric", month: "long", day: "numeric"
                  })}</strong> at {new Date(event.eventDate).toLocaleTimeString("en-IN", {
                    hour: "2-digit", minute: "2-digit"
                  })}</p>
                  <p>📍 {event.address}</p>
                  <p>👥 ~{event.estimatedCount} people expected</p>
                  {event.volunteer && (
                    <p>🙋 Hosted by <strong>{event.volunteer.username}</strong></p>
                  )}
                </div>

                {event.googleMapsLink && (
                  <a
                    href={event.googleMapsLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-3 text-sm text-blue-600 underline hover:text-blue-800"
                  >
                    🗺️ View on Google Maps
                  </a>
                )}

                <div className="flex flex-wrap gap-2 mt-3">
                  {event.problemTypes.map((p: string) => (
                    <span key={p} className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}