// =====================================================================
// NEW FILE: backend/src/routes/events.js
// =====================================================================

const express = require('express');
const router = express.Router();
const prisma = require('../lib/prisma');
const { verifyToken } = require('../middleware/auth');

// Helper: check event is at least 4 days in the future
const isFourDaysAhead = (dateStr) => {
  const eventDate = new Date(dateStr);
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 4);
  return eventDate >= minDate;
};

// ── VOLUNTEER: Create a new event ─────────────────────────────────────
router.post('/', verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role !== 'mentor') {
      return res.status(403).json({ error: 'Only volunteers can create events' });
    }

    const { title, description, problemTypes, address, googleMapsLink, eventDate, estimatedCount } = req.body;

    if (!title || !description || !problemTypes || !address || !eventDate || !estimatedCount) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (!isFourDaysAhead(eventDate)) {
      return res.status(400).json({ error: 'Event must be scheduled at least 4 days in advance' });
    }

    const event = await prisma.socialEvent.create({
      data: {
        title,
        description,
        problemTypes: Array.isArray(problemTypes) ? problemTypes : [problemTypes],
        address,
        googleMapsLink: googleMapsLink || null,
        eventDate: new Date(eventDate),
        estimatedCount: parseInt(estimatedCount),
        createdBy: req.userId,
      },
    });

    res.status(201).json({ message: 'Event created successfully', event });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── PUBLIC / YOUTH: Get all upcoming events ───────────────────────────
router.get('/upcoming', verifyToken, async (req, res) => {
  try {
    const events = await prisma.socialEvent.findMany({
      where: {
        status: 'upcoming',
        eventDate: { gte: new Date() },
      },
      include: {
        volunteer: {
          select: { id: true, username: true, email: true },
        },
      },
      orderBy: { eventDate: 'asc' },
    });

    res.json({ events });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── VOLUNTEER: Get my events ──────────────────────────────────────────
router.get('/my-events', verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role !== 'mentor') {
      return res.status(403).json({ error: 'Only volunteers can access this' });
    }

    const events = await prisma.socialEvent.findMany({
      where: { createdBy: req.userId },
      orderBy: { eventDate: 'desc' },
    });

    res.json({ events });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── VOLUNTEER: Submit actual attendance after event ───────────────────
router.post('/:eventId/attendance', verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role !== 'mentor') {
      return res.status(403).json({ error: 'Only volunteers can submit attendance' });
    }

    const event = await prisma.socialEvent.findUnique({ where: { id: req.params.eventId } });
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (event.createdBy !== req.userId) return res.status(403).json({ error: 'Not your event' });
    if (new Date(event.eventDate) > new Date()) {
      return res.status(400).json({ error: 'Event has not happened yet' });
    }

    const { actualCount } = req.body;
    if (actualCount === undefined || actualCount === null) {
      return res.status(400).json({ error: 'actualCount is required' });
    }

    const updated = await prisma.socialEvent.update({
      where: { id: req.params.eventId },
      data: {
        actualCount: parseInt(actualCount),
        status: 'completed',
      },
    });

    res.json({ message: 'Attendance submitted', event: updated });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── VOLUNTEER: Get analytics for a specific event ─────────────────────
router.get('/:eventId/analytics', verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role !== 'mentor') {
      return res.status(403).json({ error: 'Only volunteers can access analytics' });
    }

    const event = await prisma.socialEvent.findUnique({ where: { id: req.params.eventId } });
    if (!event) return res.status(404).json({ error: 'Event not found' });
    if (event.createdBy !== req.userId) return res.status(403).json({ error: 'Not your event' });

    const attendanceRate = event.actualCount !== null && event.estimatedCount > 0
      ? Math.round((event.actualCount / event.estimatedCount) * 100)
      : null;

    res.json({
      event,
      analytics: {
        estimatedCount: event.estimatedCount,
        actualCount: event.actualCount,
        attendanceRate,
        status: event.status,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ── ADMIN: Get all events + monthly analytics ─────────────────────────
router.get('/admin/all', verifyToken, async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin only' });
    }

    const events = await prisma.socialEvent.findMany({
      include: {
        volunteer: { select: { id: true, username: true, email: true } },
      },
      orderBy: { eventDate: 'desc' },
    });

    // Build monthly analytics for the past 6 months
    const now = new Date();
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthLabel = d.toLocaleString('default', { month: 'short', year: 'numeric' });
      const monthEvents = events.filter((e) => {
        const ed = new Date(e.eventDate);
        return ed.getFullYear() === d.getFullYear() && ed.getMonth() === d.getMonth();
      });

      const completed = monthEvents.filter((e) => e.status === 'completed');
      const totalEstimated = completed.reduce((sum, e) => sum + e.estimatedCount, 0);
      const totalActual = completed.reduce((sum, e) => sum + (e.actualCount || 0), 0);

      monthlyData.push({
        month: monthLabel,
        totalEvents: monthEvents.length,
        completedEvents: completed.length,
        upcomingEvents: monthEvents.filter((e) => e.status === 'upcoming').length,
        totalEstimated,
        totalActual,
        attendanceRate: totalEstimated > 0 ? Math.round((totalActual / totalEstimated) * 100) : 0,
      });
    }

    res.json({ events, monthlyAnalytics: monthlyData });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;