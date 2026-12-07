import crypto from 'crypto';
import express, { Response } from 'express';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import QRCode from 'qrcode';
import { db } from '../db/index.ts';
import {
  apartments,
  contactInquiries,
  deliveryAssignments,
  deliverySchedules,
  deliveryStaff,
  notifications,
  otpVerifications,
  parcelActivityLogs,
  parcels,
  residents,
  societies,
  users,
} from '../db/schema.ts';
import { ensureSeeded, STANDARD_SLOTS } from '../db/seed.ts';
import { AuthRequest, requireAuth, requireRole, signDemoToken } from '../middleware/auth.ts';

export const apiRouter = express.Router();

function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

function generateParcelCode(cityCode: string): string {
  const num = crypto.randomInt(1000, 9999);
  const suffix = cityCode.split('-')[1] || 'IND';
  return `PT-${suffix}-${num}`;
}

function validateNonEmptyString(val: unknown, maxLen = 160): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

// ---------------------------------------------------------------------------
// PUBLIC ENDPOINTS
// ---------------------------------------------------------------------------

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'parceltime-api' });
});

apiRouter.get('/public/societies', async (_req, res) => {
  try {
    await ensureSeeded();
    const allSocieties = await db.select().from(societies).orderBy(societies.id);
    const allApartments = await db.select().from(apartments).orderBy(apartments.tower, apartments.flatNumber);
    res.json({ societies: allSocieties, apartments: allApartments });
  } catch (error) {
    console.error('Error fetching societies:', error);
    res.status(500).json({ error: 'Unable to load societies list.' });
  }
});

apiRouter.post('/public/contact', async (req, res) => {
  try {
    await ensureSeeded();
    const name = validateNonEmptyString(req.body?.name, 100);
    const email = validateNonEmptyString(req.body?.email, 120);
    const phone = validateNonEmptyString(req.body?.phone, 30);
    const societyName = validateNonEmptyString(req.body?.societyName, 140);
    const city = validateNonEmptyString(req.body?.city, 80);
    const message = validateNonEmptyString(req.body?.message, 1000);
    const totalUnitsRaw = Number(req.body?.totalUnits);
    const totalUnits = Number.isFinite(totalUnitsRaw) && totalUnitsRaw > 0 ? Math.min(totalUnitsRaw, 10000) : 250;

    if (!name || !email || !email.includes('@') || !phone || !societyName || !city || !message) {
      return res.status(400).json({ error: 'Please complete all required partnership inquiry fields.' });
    }

    const [created] = await db
      .insert(contactInquiries)
      .values({ name, email, phone, societyName, city, totalUnits, message })
      .returning();

    res.status(201).json({
      success: true,
      inquiryId: created.id,
      message: 'Your partnership inquiry has been logged for our society onboarding team.',
    });
  } catch (error) {
    console.error('Error submitting contact inquiry:', error);
    res.status(500).json({ error: 'Failed to submit inquiry. Please try again.' });
  }
});

// ---------------------------------------------------------------------------
// AUTH & PROFILE ENDPOINTS
// ---------------------------------------------------------------------------

apiRouter.post('/auth/demo-session', async (req, res) => {
  try {
    await ensureSeeded();
    const rawRole: unknown = req.body?.role;
    if (rawRole !== 'resident' && rawRole !== 'admin' && rawRole !== 'staff') {
      return res.status(400).json({ error: 'Invalid demo persona role requested.' });
    }
    const role: 'resident' | 'admin' | 'staff' = rawRole;

    const uidMap: Record<'resident' | 'admin' | 'staff', string> = {
      resident: 'demo_resident_aarav',
      admin: 'demo_admin_meera',
      staff: 'demo_staff_rajesh',
    };

    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.uid, uidMap[role]))
      .limit(1);

    if (!user) {
      return res.status(404).json({ error: 'Demo persona not found.' });
    }

    const token = signDemoToken(user.uid, role);
    res.json({ token, role, user });
  } catch (error) {
    console.error('Demo session failed:', error);
    res.status(500).json({ error: 'Could not initialize demo session.' });
  }
});

apiRouter.get('/auth/me', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;

    let society = null;
    if (current.societyId) {
      const [soc] = await db.select().from(societies).where(eq(societies.id, current.societyId)).limit(1);
      society = soc || null;
    }

    let residentProfile = null;
    let apartment = null;
    if (current.role === 'resident') {
      const [resRow] = await db
        .select()
        .from(residents)
        .where(eq(residents.userId, current.id))
        .limit(1);
      if (resRow) {
        residentProfile = resRow;
        const [aptRow] = await db
          .select()
          .from(apartments)
          .where(eq(apartments.id, resRow.apartmentId))
          .limit(1);
        apartment = aptRow || null;
      }
    }

    let staffProfile = null;
    if (current.role === 'staff') {
      const [stfRow] = await db
        .select()
        .from(deliveryStaff)
        .where(eq(deliveryStaff.userId, current.id))
        .limit(1);
      staffProfile = stfRow || null;
    }

    const unreadNotifs = await db
      .select()
      .from(notifications)
      .where(and(eq(notifications.userId, current.id), eq(notifications.isRead, false)));

    res.json({
      user: current,
      society,
      residentProfile,
      apartment,
      staffProfile,
      unreadNotificationsCount: unreadNotifs.length,
    });
  } catch (error) {
    console.error('Error loading user profile:', error);
    res.status(500).json({ error: 'Unable to load account profile.' });
  }
});

apiRouter.post('/auth/complete-profile', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    if (current.isDemoSession) {
      return res.status(400).json({ error: 'Demo persona profile switching is locked to demo accounts.' });
    }

    const fullName = validateNonEmptyString(req.body?.fullName, 100) || current.fullName;
    const phone = validateNonEmptyString(req.body?.phone, 25) || '+91 98450 00000';
    const societyId = Number(req.body?.societyId);
    const apartmentId = Number(req.body?.apartmentId);
    const requestedRole = req.body?.role;

    const validRole: 'resident' | 'admin' | 'staff' =
      requestedRole === 'admin' || requestedRole === 'staff' ? requestedRole : 'resident';

    const [soc] = Number.isFinite(societyId)
      ? await db.select().from(societies).where(eq(societies.id, societyId)).limit(1)
      : await db.select().from(societies).limit(1);

    if (!soc) {
      return res.status(400).json({ error: 'Selected society does not exist.' });
    }

    const [updatedUser] = await db
      .update(users)
      .set({
        fullName,
        phone,
        role: validRole,
        societyId: soc.id,
      })
      .where(eq(users.id, current.id))
      .returning();

    if (validRole === 'resident') {
      const [apt] = Number.isFinite(apartmentId)
        ? await db.select().from(apartments).where(eq(apartments.id, apartmentId)).limit(1)
        : await db.select().from(apartments).where(eq(apartments.societyId, soc.id)).limit(1);

      if (apt) {
        const [existingRes] = await db
          .select()
          .from(residents)
          .where(eq(residents.userId, current.id))
          .limit(1);

        if (!existingRes) {
          await db.insert(residents).values({
            userId: current.id,
            societyId: soc.id,
            apartmentId: apt.id,
            preferredSlot: '6 PM–8 PM',
          });
        } else {
          await db
            .update(residents)
            .set({ societyId: soc.id, apartmentId: apt.id })
            .where(eq(residents.id, existingRes.id));
        }
      }
    } else if (validRole === 'staff') {
      const [existingStaff] = await db
        .select()
        .from(deliveryStaff)
        .where(eq(deliveryStaff.userId, current.id))
        .limit(1);
      if (!existingStaff) {
        await db.insert(deliveryStaff).values({
          userId: current.id,
          societyId: soc.id,
          employeeCode: `PT-STF-${crypto.randomInt(200, 999)}`,
          assignedTowers: 'Tower A, Tower B',
          shiftWindow: '10 AM–8 PM',
          status: 'available',
        });
      }
    }

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.error('Error completing registration profile:', error);
    res.status(500).json({ error: 'Failed to save account profile.' });
  }
});

// ---------------------------------------------------------------------------
// RESIDENT ENDPOINTS
// ---------------------------------------------------------------------------

async function resolveResidentContext(userId: number, societyId: number | null) {
  const [resRow] = await db.select().from(residents).where(eq(residents.userId, userId)).limit(1);
  if (resRow) return resRow;

  // Auto-provision resident link if newly Google-authenticated user enters Resident portal
  const [soc] = societyId
    ? await db.select().from(societies).where(eq(societies.id, societyId)).limit(1)
    : await db.select().from(societies).limit(1);
  const [apt] = await db.select().from(apartments).where(eq(apartments.societyId, soc.id)).limit(1);
  const [created] = await db
    .insert(residents)
    .values({
      userId,
      societyId: soc.id,
      apartmentId: apt.id,
      preferredSlot: '6 PM–8 PM',
    })
    .returning();
  await db.update(users).set({ societyId: soc.id }).where(eq(users.id, userId));
  return created;
}

apiRouter.get('/resident/dashboard', requireAuth, requireRole('resident'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const resident = await resolveResidentContext(current.id, current.societyId);

    const myParcels = await db
      .select()
      .from(parcels)
      .where(eq(parcels.residentId, resident.id))
      .orderBy(desc(parcels.arrivedAt));

    const parcelIds = myParcels.map((p) => p.id);
    const assignments = parcelIds.length
      ? await db
          .select()
          .from(deliveryAssignments)
          .where(inArray(deliveryAssignments.parcelId, parcelIds))
          .orderBy(desc(deliveryAssignments.assignedAt))
      : [];

    const otps = parcelIds.length
      ? await db
          .select()
          .from(otpVerifications)
          .where(inArray(otpVerifications.parcelId, parcelIds))
          .orderBy(desc(otpVerifications.createdAt))
      : [];

    const logs = parcelIds.length
      ? await db
          .select()
          .from(parcelActivityLogs)
          .where(inArray(parcelActivityLogs.parcelId, parcelIds))
          .orderBy(desc(parcelActivityLogs.createdAt))
          .limit(12)
      : [];

    const staffUsers = await db
      .select({
        staffId: deliveryStaff.id,
        fullName: users.fullName,
        phone: users.phone,
        employeeCode: deliveryStaff.employeeCode,
      })
      .from(deliveryStaff)
      .innerJoin(users, eq(deliveryStaff.userId, users.id));

    const enrichedParcels = myParcels.map((p) => {
      const latestAssignment = assignments.find(
        (a) => a.parcelId === p.id && a.assignmentStatus !== 'cancelled'
      );
      const activeOtp = latestAssignment
        ? otps.find((o) => o.assignmentId === latestAssignment.id)
        : undefined;
      const assignedStaff = latestAssignment?.staffId
        ? staffUsers.find((s) => s.staffId === latestAssignment.staffId)
        : undefined;
      return {
        ...p,
        assignment: latestAssignment || null,
        otp: activeOtp || null,
        staff: assignedStaff || null,
      };
    });

    const stats = {
      totalParcels: myParcels.length,
      awaitingDelivery: myParcels.filter((p) => ['received', 'stored', 'failed', 'rescheduled'].includes(p.status)).length,
      scheduledDeliveries: myParcels.filter((p) => ['scheduled', 'out_for_delivery'].includes(p.status)).length,
      deliveredCount: myParcels.filter((p) => p.status === 'delivered').length,
    };

    res.json({
      stats,
      parcels: enrichedParcels,
      recentActivity: logs,
    });
  } catch (error) {
    console.error('Error loading resident dashboard:', error);
    res.status(500).json({ error: 'Unable to load resident dashboard data.' });
  }
});

apiRouter.get('/resident/slots', requireAuth, requireRole('resident'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const resident = await resolveResidentContext(current.id, current.societyId);
    const dateParam = validateNonEmptyString(req.query.date, 20) || new Date().toISOString().slice(0, 10);

    const activeStaff = await db
      .select()
      .from(deliveryStaff)
      .where(eq(deliveryStaff.societyId, resident.societyId));
    const activeCapacity = Math.max(4, activeStaff.filter((s) => s.status !== 'off_duty').length * 4);

    let schedules = await db
      .select()
      .from(deliverySchedules)
      .where(and(eq(deliverySchedules.societyId, resident.societyId), eq(deliverySchedules.slotDate, dateParam)));

    if (schedules.length === 0) {
      const toInsert = STANDARD_SLOTS.map((slotLabel) => ({
        societyId: resident.societyId,
        slotDate: dateParam,
        slotLabel,
        maxCapacity: activeCapacity,
        bookedCount: 0,
        isBlocked: false,
      }));
      schedules = await db.insert(deliverySchedules).values(toInsert).returning();
    }

    const ordered = STANDARD_SLOTS.map((label) => {
      const found = schedules.find((s) => s.slotLabel === label);
      const maxCap = found?.maxCapacity ?? activeCapacity;
      const booked = found?.bookedCount ?? 0;
      const remaining = Math.max(0, maxCap - booked);
      return {
        id: found?.id ?? 0,
        slotDate: dateParam,
        slotLabel: label,
        maxCapacity: maxCap,
        bookedCount: booked,
        remainingCapacity: remaining,
        isBlocked: found?.isBlocked ?? false,
        availabilityStatus:
          found?.isBlocked
            ? 'Blocked by Admin'
            : remaining === 0
            ? 'Full'
            : remaining <= 3
            ? 'Limited Capacity'
            : 'Available',
      };
    });

    res.json({ date: dateParam, activeStaffCount: activeStaff.length, slots: ordered });
  } catch (error) {
    console.error('Error fetching delivery slots:', error);
    res.status(500).json({ error: 'Unable to load slot capacity.' });
  }
});

apiRouter.post('/resident/schedule', requireAuth, requireRole('resident'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const resident = await resolveResidentContext(current.id, current.societyId);

    const parcelId = Number(req.body?.parcelId);
    const slotDate = validateNonEmptyString(req.body?.slotDate, 20);
    const slotLabel = validateNonEmptyString(req.body?.slotLabel, 30);

    if (!Number.isFinite(parcelId) || !slotDate || !slotLabel || !STANDARD_SLOTS.includes(slotLabel as typeof STANDARD_SLOTS[number])) {
      return res.status(400).json({ error: 'Please select a valid parcel, date, and time slot.' });
    }

    const [parcel] = await db
      .select()
      .from(parcels)
      .where(and(eq(parcels.id, parcelId), eq(parcels.residentId, resident.id)))
      .limit(1);

    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found for your apartment.' });
    }
    if (parcel.status === 'delivered') {
      return res.status(400).json({ error: 'Delivered parcels cannot be rescheduled.' });
    }

    // Ensure slot record exists and has capacity
    let [schedule] = await db
      .select()
      .from(deliverySchedules)
      .where(
        and(
          eq(deliverySchedules.societyId, resident.societyId),
          eq(deliverySchedules.slotDate, slotDate),
          eq(deliverySchedules.slotLabel, slotLabel)
        )
      )
      .limit(1);

    if (!schedule) {
      const [createdSchedule] = await db
        .insert(deliverySchedules)
        .values({
          societyId: resident.societyId,
          slotDate,
          slotLabel,
          maxCapacity: 12,
          bookedCount: 0,
          isBlocked: false,
        })
        .returning();
      schedule = createdSchedule;
    }

    if (schedule.isBlocked || schedule.bookedCount >= schedule.maxCapacity) {
      return res.status(409).json({ error: 'Selected slot is no longer available. Please choose another window.' });
    }

    // Cancel any existing active assignment for this parcel (reschedule case)
    const previousAssignments = await db
      .select()
      .from(deliveryAssignments)
      .where(
        and(
          eq(deliveryAssignments.parcelId, parcel.id),
          inArray(deliveryAssignments.assignmentStatus, ['assigned', 'in_transit'])
        )
      );

    for (const prev of previousAssignments) {
      await db
        .update(deliveryAssignments)
        .set({ assignmentStatus: 'cancelled' })
        .where(eq(deliveryAssignments.id, prev.id));
      if (prev.scheduleId) {
        await db
          .update(deliverySchedules)
          .set({ bookedCount: sql`GREATEST(0, ${deliverySchedules.bookedCount} - 1)` })
          .where(eq(deliverySchedules.id, prev.scheduleId));
      }
    }

    // Find available staff in society
    const staffMembers = await db
      .select()
      .from(deliveryStaff)
      .where(eq(deliveryStaff.societyId, resident.societyId));
    const chosenStaff = staffMembers.find((s) => s.status === 'available') || staffMembers[0] || null;

    await db
      .update(deliverySchedules)
      .set({ bookedCount: sql`${deliverySchedules.bookedCount} + 1` })
      .where(eq(deliverySchedules.id, schedule.id));

    const [assignment] = await db
      .insert(deliveryAssignments)
      .values({
        parcelId: parcel.id,
        scheduleId: schedule.id,
        staffId: chosenStaff?.id ?? null,
        slotDate,
        slotLabel,
        assignmentStatus: 'assigned',
      })
      .returning();

    const otpCode = generateSixDigitOtp();
    const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
    const [otp] = await db
      .insert(otpVerifications)
      .values({
        parcelId: parcel.id,
        assignmentId: assignment.id,
        otpCode,
        isVerified: false,
        expiresAt,
      })
      .returning();

    const isReschedule = previousAssignments.length > 0 || parcel.status === 'failed';
    await db
      .update(parcels)
      .set({ status: 'scheduled' })
      .where(eq(parcels.id, parcel.id));

    await db.insert(parcelActivityLogs).values({
      parcelId: parcel.id,
      actorUserId: current.id,
      actorName: current.fullName,
      action: isReschedule ? 'Delivery Rescheduled' : 'Doorstep Delivery Scheduled',
      details: `Booked for ${slotDate} · ${slotLabel}. Handover OTP ${otpCode} issued.`,
    });

    await db.insert(notifications).values({
      userId: current.id,
      societyId: resident.societyId,
      title: `Delivery ${isReschedule ? 'rescheduled' : 'confirmed'} for ${parcel.parcelCode}`,
      message: `Scheduled for ${slotDate} (${slotLabel}). Share handover OTP ${otpCode} with the concierge.`,
      channel: 'fcm_simulated',
      isRead: false,
    });

    res.status(201).json({
      success: true,
      assignment,
      otpCode: otp.otpCode,
      parcelStatus: 'scheduled',
    });
  } catch (error) {
    console.error('Error scheduling delivery:', error);
    res.status(500).json({ error: 'Unable to schedule delivery.' });
  }
});

apiRouter.post('/resident/cancel-schedule', requireAuth, requireRole('resident'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const resident = await resolveResidentContext(current.id, current.societyId);
    const parcelId = Number(req.body?.parcelId);

    if (!Number.isFinite(parcelId)) {
      return res.status(400).json({ error: 'Invalid parcel identifier.' });
    }

    const [parcel] = await db
      .select()
      .from(parcels)
      .where(and(eq(parcels.id, parcelId), eq(parcels.residentId, resident.id)))
      .limit(1);

    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found.' });
    }
    if (parcel.status === 'delivered') {
      return res.status(400).json({ error: 'Delivered parcels cannot be cancelled.' });
    }

    const activeAssignments = await db
      .select()
      .from(deliveryAssignments)
      .where(
        and(
          eq(deliveryAssignments.parcelId, parcel.id),
          inArray(deliveryAssignments.assignmentStatus, ['assigned', 'in_transit'])
        )
      );

    for (const active of activeAssignments) {
      await db
        .update(deliveryAssignments)
        .set({ assignmentStatus: 'cancelled' })
        .where(eq(deliveryAssignments.id, active.id));
      if (active.scheduleId) {
        await db
          .update(deliverySchedules)
          .set({ bookedCount: sql`GREATEST(0, ${deliverySchedules.bookedCount} - 1)` })
          .where(eq(deliverySchedules.id, active.scheduleId));
      }
    }

    await db.update(parcels).set({ status: 'stored' }).where(eq(parcels.id, parcel.id));

    await db.insert(parcelActivityLogs).values({
      parcelId: parcel.id,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Scheduled Delivery Cancelled',
      details: 'Parcel returned to receiving room storage queue.',
    });

    res.json({ success: true, parcelStatus: 'stored' });
  } catch (error) {
    console.error('Error cancelling schedule:', error);
    res.status(500).json({ error: 'Unable to cancel scheduled delivery.' });
  }
});

apiRouter.post('/resident/verify-otp', requireAuth, requireRole('resident'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const resident = await resolveResidentContext(current.id, current.societyId);
    const parcelId = Number(req.body?.parcelId);
    const otpInput = validateNonEmptyString(req.body?.otpCode, 10);

    if (!Number.isFinite(parcelId) || !otpInput) {
      return res.status(400).json({ error: 'Enter the 6-digit OTP to confirm parcel handover.' });
    }

    const [parcel] = await db
      .select()
      .from(parcels)
      .where(and(eq(parcels.id, parcelId), eq(parcels.residentId, resident.id)))
      .limit(1);

    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found.' });
    }

    const [otpRecord] = await db
      .select()
      .from(otpVerifications)
      .where(and(eq(otpVerifications.parcelId, parcel.id), eq(otpVerifications.isVerified, false)))
      .orderBy(desc(otpVerifications.createdAt))
      .limit(1);

    if (!otpRecord || otpRecord.otpCode !== otpInput) {
      return res.status(400).json({ error: 'Incorrect OTP code. Please verify and try again.' });
    }

    const now = new Date();
    await db
      .update(otpVerifications)
      .set({ isVerified: true, verifiedAt: now })
      .where(eq(otpVerifications.id, otpRecord.id));

    await db
      .update(deliveryAssignments)
      .set({ assignmentStatus: 'completed', completedAt: now })
      .where(eq(deliveryAssignments.id, otpRecord.assignmentId));

    await db
      .update(parcels)
      .set({ status: 'delivered', deliveredAt: now })
      .where(eq(parcels.id, parcel.id));

    await db.insert(parcelActivityLogs).values({
      parcelId: parcel.id,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Handover Confirmed by Resident',
      details: `Resident verified handover OTP (${otpInput}) and confirmed receipt.`,
    });

    res.json({ success: true, parcelStatus: 'delivered' });
  } catch (error) {
    console.error('Error verifying resident OTP:', error);
    res.status(500).json({ error: 'Failed to confirm parcel handover.' });
  }
});

apiRouter.get('/resident/notifications', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const list = await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, req.currentUser!.id))
      .orderBy(desc(notifications.createdAt))
      .limit(30);
    res.json({ notifications: list });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

apiRouter.post('/resident/notifications/read', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, req.currentUser!.id));
    res.json({ success: true });
  } catch (error) {
    console.error('Error marking notifications read:', error);
    res.status(500).json({ error: 'Unable to update notifications.' });
  }
});

apiRouter.patch('/resident/profile', requireAuth, requireRole('resident'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const phone = validateNonEmptyString(req.body?.phone, 25);
    const preferredSlot = validateNonEmptyString(req.body?.preferredSlot, 30);
    const notificationsEnabled = typeof req.body?.notificationsEnabled === 'boolean' ? req.body.notificationsEnabled : undefined;
    const smsAlertsEnabled = typeof req.body?.smsAlertsEnabled === 'boolean' ? req.body.smsAlertsEnabled : undefined;

    if (phone) {
      await db.update(users).set({ phone }).where(eq(users.id, current.id));
    }
    const resident = await resolveResidentContext(current.id, current.societyId);
    const [updated] = await db
      .update(residents)
      .set({
        ...(preferredSlot ? { preferredSlot } : {}),
        ...(notificationsEnabled !== undefined ? { notificationsEnabled } : {}),
        ...(smsAlertsEnabled !== undefined ? { smsAlertsEnabled } : {}),
      })
      .where(eq(residents.id, resident.id))
      .returning();

    res.json({ success: true, residentProfile: updated });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update resident settings.' });
  }
});

// ---------------------------------------------------------------------------
// ADMIN ENDPOINTS
// ---------------------------------------------------------------------------

async function getAdminSocietyId(currentUser: AuthRequest['currentUser']): Promise<number> {
  if (currentUser?.societyId) return currentUser.societyId;
  const [soc] = await db.select().from(societies).limit(1);
  return soc.id;
}

apiRouter.get('/admin/overview', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);

    const allParcels = await db
      .select()
      .from(parcels)
      .where(eq(parcels.societyId, societyId))
      .orderBy(desc(parcels.arrivedAt));

    const staffList = await db
      .select()
      .from(deliveryStaff)
      .where(eq(deliveryStaff.societyId, societyId));

    const logs = await db
      .select()
      .from(parcelActivityLogs)
      .orderBy(desc(parcelActivityLogs.createdAt))
      .limit(10);

    const todayStr = new Date().toISOString().slice(0, 10);
    const todaySlots = await db
      .select()
      .from(deliverySchedules)
      .where(and(eq(deliverySchedules.societyId, societyId), eq(deliverySchedules.slotDate, todayStr)));

    const nowMs = Date.now();
    const delayedCount = allParcels.filter((p) => {
      if (p.status === 'failed') return true;
      if (p.status !== 'delivered' && nowMs - new Date(p.arrivedAt).getTime() > 24 * 60 * 60 * 1000) {
        return true;
      }
      return false;
    }).length;

    const metrics = {
      totalReceived: allParcels.length,
      awaitingCollection: allParcels.filter((p) => ['received', 'stored', 'rescheduled'].includes(p.status)).length,
      scheduledDeliveries: allParcels.filter((p) => ['scheduled', 'out_for_delivery'].includes(p.status)).length,
      deliveriesCompleted: allParcels.filter((p) => p.status === 'delivered').length,
      delayedParcels: delayedCount,
      activeStaff: staffList.filter((s) => s.status !== 'off_duty').length,
    };

    res.json({ metrics, todaySlots, recentLogs: logs });
  } catch (error) {
    console.error('Error loading admin overview:', error);
    res.status(500).json({ error: 'Unable to load administration metrics.' });
  }
});

apiRouter.get('/admin/parcels', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);

    const rows = await db
      .select({
        parcel: parcels,
        residentUser: {
          fullName: users.fullName,
          email: users.email,
          phone: users.phone,
        },
        apartment: apartments,
      })
      .from(parcels)
      .innerJoin(residents, eq(parcels.residentId, residents.id))
      .innerJoin(users, eq(residents.userId, users.id))
      .innerJoin(apartments, eq(parcels.apartmentId, apartments.id))
      .where(eq(parcels.societyId, societyId))
      .orderBy(desc(parcels.arrivedAt));

    const parcelIds = rows.map((r) => r.parcel.id);
    const assignments = parcelIds.length
      ? await db
          .select()
          .from(deliveryAssignments)
          .where(inArray(deliveryAssignments.parcelId, parcelIds))
          .orderBy(desc(deliveryAssignments.assignedAt))
      : [];

    const logs = parcelIds.length
      ? await db
          .select()
          .from(parcelActivityLogs)
          .where(inArray(parcelActivityLogs.parcelId, parcelIds))
          .orderBy(desc(parcelActivityLogs.createdAt))
      : [];

    const enriched = rows.map((r) => ({
      ...r.parcel,
      residentName: r.residentUser.fullName,
      residentEmail: r.residentUser.email,
      residentPhone: r.residentUser.phone,
      tower: r.apartment.tower,
      flatNumber: r.apartment.flatNumber,
      assignment: assignments.find((a) => a.parcelId === r.parcel.id && a.assignmentStatus !== 'cancelled') || null,
      history: logs.filter((l) => l.parcelId === r.parcel.id),
    }));

    res.json({ parcels: enriched });
  } catch (error) {
    console.error('Error fetching admin parcels:', error);
    res.status(500).json({ error: 'Unable to load society parcels.' });
  }
});

apiRouter.post('/admin/parcels', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const societyId = await getAdminSocietyId(current);

    const residentId = Number(req.body?.residentId);
    const courierName = validateNonEmptyString(req.body?.courierName, 80);
    const trackingNumber = validateNonEmptyString(req.body?.trackingNumber, 80);
    const category = validateNonEmptyString(req.body?.category, 60) || 'E-Commerce Box';
    const storageLocation = validateNonEmptyString(req.body?.storageLocation, 60);
    const weightKg = validateNonEmptyString(req.body?.weightKg, 10) || '1.50';
    const notes = validateNonEmptyString(req.body?.notes, 300) || 'Logged at main receiving desk.';

    if (!Number.isFinite(residentId) || !courierName || !trackingNumber || !storageLocation) {
      return res.status(400).json({ error: 'Resident, courier, tracking number, and storage bay are required.' });
    }

    const [resident] = await db
      .select()
      .from(residents)
      .where(and(eq(residents.id, residentId), eq(residents.societyId, societyId)))
      .limit(1);

    if (!resident) {
      return res.status(404).json({ error: 'Selected resident was not found in this society.' });
    }

    const [soc] = await db.select().from(societies).where(eq(societies.id, societyId)).limit(1);
    const parcelCode = generateParcelCode(soc?.code || 'PT-IND');

    const [created] = await db
      .insert(parcels)
      .values({
        parcelCode,
        societyId,
        residentId: resident.id,
        apartmentId: resident.apartmentId,
        courierName,
        trackingNumber,
        category,
        weightKg,
        storageLocation,
        receivedByStaffName: current.fullName,
        status: 'stored',
        notes,
      })
      .returning();

    await db.insert(parcelActivityLogs).values({
      parcelId: created.id,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Parcel Registered at Receiving Facility',
      details: `Courier ${courierName} (${trackingNumber}) stored at ${storageLocation}.`,
    });

    await db.insert(notifications).values({
      userId: resident.userId,
      societyId,
      title: `New parcel ${parcelCode} arrived from ${courierName}`,
      message: `Secured in ${storageLocation}. Open Schedule Delivery to pick your doorstep window.`,
      channel: 'fcm_simulated',
      isRead: false,
    });

    res.status(201).json({ success: true, parcel: created });
  } catch (error) {
    console.error('Error registering parcel:', error);
    res.status(500).json({ error: 'Failed to register incoming parcel.' });
  }
});

apiRouter.patch('/admin/parcels/:id', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const parcelId = Number(req.params.id);
    const status = validateNonEmptyString(req.body?.status, 30);
    const storageLocation = validateNonEmptyString(req.body?.storageLocation, 60);

    if (!Number.isFinite(parcelId)) {
      return res.status(400).json({ error: 'Invalid parcel ID.' });
    }

    const [existing] = await db.select().from(parcels).where(eq(parcels.id, parcelId)).limit(1);
    if (!existing) {
      return res.status(404).json({ error: 'Parcel not found.' });
    }

    const allowedStatuses = ['received', 'stored', 'scheduled', 'out_for_delivery', 'delivered', 'failed', 'rescheduled'];
    const nextStatus = status && allowedStatuses.includes(status) ? status : existing.status;

    const [updated] = await db
      .update(parcels)
      .set({
        status: nextStatus,
        ...(storageLocation ? { storageLocation } : {}),
        ...(nextStatus === 'delivered' ? { deliveredAt: new Date() } : {}),
      })
      .where(eq(parcels.id, parcelId))
      .returning();

    await db.insert(parcelActivityLogs).values({
      parcelId: updated.id,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Admin Updated Parcel Record',
      details: `Status: ${updated.status} · Location: ${updated.storageLocation}.`,
    });

    res.json({ success: true, parcel: updated });
  } catch (error) {
    console.error('Error updating parcel:', error);
    res.status(500).json({ error: 'Unable to update parcel.' });
  }
});

apiRouter.get('/admin/parcels/:id/qr', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parcelId = Number(req.params.id);
    if (!Number.isFinite(parcelId)) {
      return res.status(400).json({ error: 'Invalid parcel ID.' });
    }
    const [parcel] = await db.select().from(parcels).where(eq(parcels.id, parcelId)).limit(1);
    if (!parcel) {
      return res.status(404).json({ error: 'Parcel not found.' });
    }
    const payload = JSON.stringify({
      parcelCode: parcel.parcelCode,
      trackingNumber: parcel.trackingNumber,
      storageLocation: parcel.storageLocation,
    });
    const qrDataUrl = await QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: '#101828', light: '#FFFFFF' },
    });
    res.json({ parcelCode: parcel.parcelCode, qrDataUrl });
  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).json({ error: 'Unable to generate parcel QR code.' });
  }
});

apiRouter.get('/admin/deliveries', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);

    const assignments = await db
      .select({
        assignment: deliveryAssignments,
        parcel: parcels,
        apartment: apartments,
        residentUser: {
          fullName: users.fullName,
          phone: users.phone,
        },
      })
      .from(deliveryAssignments)
      .innerJoin(parcels, eq(deliveryAssignments.parcelId, parcels.id))
      .innerJoin(apartments, eq(parcels.apartmentId, apartments.id))
      .innerJoin(residents, eq(parcels.residentId, residents.id))
      .innerJoin(users, eq(residents.userId, users.id))
      .where(eq(parcels.societyId, societyId))
      .orderBy(desc(deliveryAssignments.assignedAt));

    const staffList = await db
      .select({
        staff: deliveryStaff,
        user: { fullName: users.fullName, phone: users.phone },
      })
      .from(deliveryStaff)
      .innerJoin(users, eq(deliveryStaff.userId, users.id))
      .where(eq(deliveryStaff.societyId, societyId));

    const schedules = await db
      .select()
      .from(deliverySchedules)
      .where(eq(deliverySchedules.societyId, societyId))
      .orderBy(deliverySchedules.slotDate, deliverySchedules.id);

    res.json({
      assignments: assignments.map((row) => {
        const staffMember = staffList.find((s) => s.staff.id === row.assignment.staffId);
        return {
          ...row.assignment,
          parcelCode: row.parcel.parcelCode,
          courierName: row.parcel.courierName,
          storageLocation: row.parcel.storageLocation,
          parcelStatus: row.parcel.status,
          tower: row.apartment.tower,
          flatNumber: row.apartment.flatNumber,
          residentName: row.residentUser.fullName,
          residentPhone: row.residentUser.phone,
          staffName: staffMember?.user.fullName || 'Unassigned',
        };
      }),
      staff: staffList.map((s) => ({ ...s.staff, fullName: s.user.fullName, phone: s.user.phone })),
      schedules,
    });
  } catch (error) {
    console.error('Error fetching admin deliveries:', error);
    res.status(500).json({ error: 'Unable to load delivery operations.' });
  }
});

apiRouter.post('/admin/deliveries/:assignmentId/assign', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const current = req.currentUser!;
    const assignmentId = Number(req.params.assignmentId);
    const staffId = Number(req.body?.staffId);
    const slotLabel = validateNonEmptyString(req.body?.slotLabel, 30);

    if (!Number.isFinite(assignmentId) || !Number.isFinite(staffId)) {
      return res.status(400).json({ error: 'Assignment ID and staff member are required.' });
    }

    const [updated] = await db
      .update(deliveryAssignments)
      .set({
        staffId,
        ...(slotLabel ? { slotLabel } : {}),
        assignmentStatus: 'assigned',
      })
      .where(eq(deliveryAssignments.id, assignmentId))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Delivery assignment not found.' });
    }

    await db.update(parcels).set({ status: 'scheduled' }).where(eq(parcels.id, updated.parcelId));

    await db.insert(parcelActivityLogs).values({
      parcelId: updated.parcelId,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Staff Assigned by Operations',
      details: `Assigned to staff ID #${staffId} for ${updated.slotDate} · ${updated.slotLabel}.`,
    });

    res.json({ success: true, assignment: updated });
  } catch (error) {
    console.error('Error assigning staff:', error);
    res.status(500).json({ error: 'Unable to assign delivery executive.' });
  }
});

apiRouter.post('/admin/slots/manage', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const scheduleId = Number(req.body?.scheduleId);
    const maxCapacity = Number(req.body?.maxCapacity);
    const isBlocked = typeof req.body?.isBlocked === 'boolean' ? req.body.isBlocked : undefined;

    if (!Number.isFinite(scheduleId)) {
      return res.status(400).json({ error: 'Invalid slot schedule ID.' });
    }

    const [updated] = await db
      .update(deliverySchedules)
      .set({
        ...(Number.isFinite(maxCapacity) && maxCapacity >= 1 ? { maxCapacity: Math.min(maxCapacity, 50) } : {}),
        ...(isBlocked !== undefined ? { isBlocked } : {}),
      })
      .where(eq(deliverySchedules.id, scheduleId))
      .returning();

    res.json({ success: true, schedule: updated });
  } catch (error) {
    console.error('Error updating slot configuration:', error);
    res.status(500).json({ error: 'Unable to update slot settings.' });
  }
});

apiRouter.get('/admin/residents', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);

    const rows = await db
      .select({
        resident: residents,
        user: users,
        apartment: apartments,
      })
      .from(residents)
      .innerJoin(users, eq(residents.userId, users.id))
      .innerJoin(apartments, eq(residents.apartmentId, apartments.id))
      .where(eq(residents.societyId, societyId))
      .orderBy(apartments.tower, apartments.flatNumber);

    const allParcels = await db.select().from(parcels).where(eq(parcels.societyId, societyId));

    const result = rows.map((r) => ({
      id: r.resident.id,
      userId: r.user.id,
      fullName: r.user.fullName,
      email: r.user.email,
      phone: r.user.phone,
      isActive: r.user.isActive,
      apartmentId: r.apartment.id,
      tower: r.apartment.tower,
      flatNumber: r.apartment.flatNumber,
      preferredSlot: r.resident.preferredSlot,
      parcelCount: allParcels.filter((p) => p.residentId === r.resident.id).length,
    }));

    const societyApartments = await db
      .select()
      .from(apartments)
      .where(eq(apartments.societyId, societyId))
      .orderBy(apartments.tower, apartments.flatNumber);

    res.json({ residents: result, apartments: societyApartments });
  } catch (error) {
    console.error('Error loading residents:', error);
    res.status(500).json({ error: 'Unable to load residents directory.' });
  }
});

apiRouter.post('/admin/residents', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);
    const fullName = validateNonEmptyString(req.body?.fullName, 100);
    const email = validateNonEmptyString(req.body?.email, 120);
    const phone = validateNonEmptyString(req.body?.phone, 25);
    const apartmentId = Number(req.body?.apartmentId);

    if (!fullName || !email || !email.includes('@') || !phone || !Number.isFinite(apartmentId)) {
      return res.status(400).json({ error: 'Name, valid email, phone, and apartment are required.' });
    }

    const [createdUser] = await db
      .insert(users)
      .values({
        uid: `res_${crypto.randomBytes(6).toString('hex')}`,
        email,
        fullName,
        phone,
        role: 'resident',
        isActive: true,
        societyId,
      })
      .returning();

    const [createdResident] = await db
      .insert(residents)
      .values({
        userId: createdUser.id,
        societyId,
        apartmentId,
        preferredSlot: '6 PM–8 PM',
      })
      .returning();

    res.status(201).json({ success: true, resident: createdResident, user: createdUser });
  } catch (error) {
    console.error('Error creating resident:', error);
    res.status(500).json({ error: 'Failed to add resident.' });
  }
});

apiRouter.patch('/admin/residents/:userId/toggle', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = Number(req.params.userId);
    const isActive = Boolean(req.body?.isActive);
    if (!Number.isFinite(userId)) {
      return res.status(400).json({ error: 'Invalid user ID.' });
    }
    const [updated] = await db
      .update(users)
      .set({ isActive })
      .where(eq(users.id, userId))
      .returning();
    res.json({ success: true, user: updated });
  } catch (error) {
    console.error('Error toggling resident active status:', error);
    res.status(500).json({ error: 'Unable to update resident status.' });
  }
});

apiRouter.post('/admin/apartments', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const societyId = await getAdminSocietyId(req.currentUser);
    const tower = validateNonEmptyString(req.body?.tower, 40);
    const flatNumber = validateNonEmptyString(req.body?.flatNumber, 20);
    const floor = Number(req.body?.floor);
    const intercomExt = validateNonEmptyString(req.body?.intercomExt, 12);

    if (!tower || !flatNumber || !Number.isFinite(floor)) {
      return res.status(400).json({ error: 'Tower, floor, and flat number are required.' });
    }

    const [created] = await db
      .insert(apartments)
      .values({ societyId, tower, floor, flatNumber, intercomExt })
      .returning();

    res.status(201).json({ success: true, apartment: created });
  } catch (error) {
    console.error('Error adding apartment:', error);
    res.status(500).json({ error: 'Unable to add apartment unit.' });
  }
});

apiRouter.get('/admin/staff', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);

    const rows = await db
      .select({
        staff: deliveryStaff,
        user: users,
      })
      .from(deliveryStaff)
      .innerJoin(users, eq(deliveryStaff.userId, users.id))
      .where(eq(deliveryStaff.societyId, societyId));

    const assignments = await db.select().from(deliveryAssignments);

    const staff = rows.map((r) => ({
      ...r.staff,
      fullName: r.user.fullName,
      email: r.user.email,
      phone: r.user.phone,
      activeCount: assignments.filter(
        (a) => a.staffId === r.staff.id && ['assigned', 'in_transit'].includes(a.assignmentStatus)
      ).length,
      completedCount: assignments.filter(
        (a) => a.staffId === r.staff.id && a.assignmentStatus === 'completed'
      ).length,
    }));

    res.json({ staff });
  } catch (error) {
    console.error('Error loading delivery staff:', error);
    res.status(500).json({ error: 'Unable to load staff roster.' });
  }
});

apiRouter.patch('/admin/staff/:id', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    const id = Number(req.params.id);
    const status = validateNonEmptyString(req.body?.status, 30);
    const assignedTowers = validateNonEmptyString(req.body?.assignedTowers, 100);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid staff ID.' });
    }
    const [updated] = await db
      .update(deliveryStaff)
      .set({
        ...(status && ['available', 'on_route', 'off_duty'].includes(status) ? { status } : {}),
        ...(assignedTowers ? { assignedTowers } : {}),
      })
      .where(eq(deliveryStaff.id, id))
      .returning();
    res.json({ success: true, staff: updated });
  } catch (error) {
    console.error('Error updating staff:', error);
    res.status(500).json({ error: 'Unable to update staff record.' });
  }
});

apiRouter.get('/admin/reports', requireAuth, requireRole('admin'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const societyId = await getAdminSocietyId(req.currentUser);
    const allParcels = await db.select().from(parcels).where(eq(parcels.societyId, societyId));
    const allAssignments = await db.select().from(deliveryAssignments);

    const courierMap = new Map<string, number>();
    const storageMap = new Map<string, number>();
    for (const p of allParcels) {
      courierMap.set(p.courierName, (courierMap.get(p.courierName) || 0) + 1);
      if (p.status !== 'delivered') {
        storageMap.set(p.storageLocation, (storageMap.get(p.storageLocation) || 0) + 1);
      }
    }

    const slotMap = new Map<string, number>();
    for (const a of allAssignments) {
      if (a.assignmentStatus !== 'cancelled') {
        slotMap.set(a.slotLabel, (slotMap.get(a.slotLabel) || 0) + 1);
      }
    }

    res.json({
      courierBreakdown: Array.from(courierMap.entries()).map(([courier, total]) => ({ courier, total })),
      storageOccupancy: Array.from(storageMap.entries()).map(([bay, occupied]) => ({ bay, occupied })),
      slotDemand: STANDARD_SLOTS.map((slot) => ({ slot, bookings: slotMap.get(slot) || 0 })),
    });
  } catch (error) {
    console.error('Error generating reports:', error);
    res.status(500).json({ error: 'Unable to compute society reports.' });
  }
});

// ---------------------------------------------------------------------------
// DELIVERY STAFF ENDPOINTS
// ---------------------------------------------------------------------------

async function resolveStaffContext(userId: number, societyId: number | null) {
  const [staffRow] = await db.select().from(deliveryStaff).where(eq(deliveryStaff.userId, userId)).limit(1);
  if (staffRow) return staffRow;

  const [soc] = societyId
    ? await db.select().from(societies).where(eq(societies.id, societyId)).limit(1)
    : await db.select().from(societies).limit(1);
  const [created] = await db
    .insert(deliveryStaff)
    .values({
      userId,
      societyId: soc.id,
      employeeCode: `PT-STF-${crypto.randomInt(200, 999)}`,
      assignedTowers: 'Tower A, Tower B',
      shiftWindow: '10 AM–8 PM',
      status: 'available',
    })
    .returning();
  return created;
}

apiRouter.get('/staff/assignments', requireAuth, requireRole('staff'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const staff = await resolveStaffContext(current.id, current.societyId);

    const rows = await db
      .select({
        assignment: deliveryAssignments,
        parcel: parcels,
        apartment: apartments,
        residentUser: {
          fullName: users.fullName,
          phone: users.phone,
        },
      })
      .from(deliveryAssignments)
      .innerJoin(parcels, eq(deliveryAssignments.parcelId, parcels.id))
      .innerJoin(apartments, eq(parcels.apartmentId, apartments.id))
      .innerJoin(residents, eq(parcels.residentId, residents.id))
      .innerJoin(users, eq(residents.userId, users.id))
      .where(eq(deliveryAssignments.staffId, staff.id))
      .orderBy(desc(deliveryAssignments.assignedAt));

    // Note: Intentionally omit otpCode so staff genuinely verify the resident's 6-digit OTP
    const deliveries = rows
      .filter((r) => r.assignment.assignmentStatus !== 'cancelled')
      .map((r) => ({
        assignmentId: r.assignment.id,
        parcelId: r.parcel.id,
        parcelCode: r.parcel.parcelCode,
        courierName: r.parcel.courierName,
        trackingNumber: r.parcel.trackingNumber,
        category: r.parcel.category,
        storageLocation: r.parcel.storageLocation,
        parcelStatus: r.parcel.status,
        assignmentStatus: r.assignment.assignmentStatus,
        slotDate: r.assignment.slotDate,
        slotLabel: r.assignment.slotLabel,
        failureReason: r.assignment.failureReason,
        tower: r.apartment.tower,
        floor: r.apartment.floor,
        flatNumber: r.apartment.flatNumber,
        intercomExt: r.apartment.intercomExt,
        residentName: r.residentUser.fullName,
        residentPhone: r.residentUser.phone,
        completedAt: r.assignment.completedAt,
      }));

    res.json({ staff, deliveries });
  } catch (error) {
    console.error('Error loading staff assignments:', error);
    res.status(500).json({ error: 'Unable to load your assigned deliveries.' });
  }
});

apiRouter.post('/staff/scan-qr', requireAuth, requireRole('staff'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const staff = await resolveStaffContext(current.id, current.societyId);
    const rawCode = validateNonEmptyString(req.body?.parcelCode, 300);

    if (!rawCode) {
      return res.status(400).json({ error: 'Enter or scan a valid Parcel ID.' });
    }

    let parcelCode = rawCode;
    if (rawCode.startsWith('{')) {
      try {
        const parsed = JSON.parse(rawCode);
        if (typeof parsed.parcelCode === 'string') {
          parcelCode = parsed.parcelCode;
        }
      } catch {
        // Fallback to rawCode
      }
    }

    const [parcel] = await db.select().from(parcels).where(eq(parcels.parcelCode, parcelCode)).limit(1);
    if (!parcel) {
      return res.status(404).json({ error: `No parcel found with code ${parcelCode}.` });
    }

    const [assignment] = await db
      .select()
      .from(deliveryAssignments)
      .where(
        and(
          eq(deliveryAssignments.parcelId, parcel.id),
          eq(deliveryAssignments.staffId, staff.id),
          inArray(deliveryAssignments.assignmentStatus, ['assigned', 'in_transit'])
        )
      )
      .limit(1);

    if (!assignment) {
      return res.status(403).json({
        error: `Parcel ${parcelCode} is not in your active delivery route.`,
      });
    }

    await db
      .update(deliveryAssignments)
      .set({ assignmentStatus: 'in_transit' })
      .where(eq(deliveryAssignments.id, assignment.id));

    await db
      .update(parcels)
      .set({ status: 'out_for_delivery' })
      .where(eq(parcels.id, parcel.id));

    await db.insert(parcelActivityLogs).values({
      parcelId: parcel.id,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'QR Verified & Out for Delivery',
      details: `Staff ${staff.employeeCode} scanned ${parcelCode} from ${parcel.storageLocation}.`,
    });

    res.json({ success: true, parcelCode: parcel.parcelCode, status: 'out_for_delivery' });
  } catch (error) {
    console.error('Error scanning QR:', error);
    res.status(500).json({ error: 'QR verification failed.' });
  }
});

apiRouter.post('/staff/complete-delivery', requireAuth, requireRole('staff'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const staff = await resolveStaffContext(current.id, current.societyId);
    const assignmentId = Number(req.body?.assignmentId);
    const otpInput = validateNonEmptyString(req.body?.otpCode, 10);

    if (!Number.isFinite(assignmentId) || !otpInput) {
      return res.status(400).json({ error: 'Assignment ID and 6-digit resident OTP are required.' });
    }

    const [assignment] = await db
      .select()
      .from(deliveryAssignments)
      .where(and(eq(deliveryAssignments.id, assignmentId), eq(deliveryAssignments.staffId, staff.id)))
      .limit(1);

    if (!assignment) {
      return res.status(404).json({ error: 'Assigned delivery record not found.' });
    }

    const [otpRecord] = await db
      .select()
      .from(otpVerifications)
      .where(and(eq(otpVerifications.assignmentId, assignment.id), eq(otpVerifications.isVerified, false)))
      .orderBy(desc(otpVerifications.createdAt))
      .limit(1);

    if (!otpRecord || otpRecord.otpCode !== otpInput) {
      return res.status(400).json({ error: 'Invalid handover OTP. Please re-verify with the resident.' });
    }

    const now = new Date();
    await db
      .update(otpVerifications)
      .set({ isVerified: true, verifiedAt: now })
      .where(eq(otpVerifications.id, otpRecord.id));

    await db
      .update(deliveryAssignments)
      .set({ assignmentStatus: 'completed', completedAt: now })
      .where(eq(deliveryAssignments.id, assignment.id));

    const [updatedParcel] = await db
      .update(parcels)
      .set({ status: 'delivered', deliveredAt: now })
      .where(eq(parcels.id, assignment.parcelId))
      .returning();

    await db.insert(parcelActivityLogs).values({
      parcelId: assignment.parcelId,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Delivered & OTP Verified by Staff',
      details: `Concierge ${staff.employeeCode} completed doorstep handover via OTP.`,
    });

    const [resident] = await db
      .select()
      .from(residents)
      .where(eq(residents.id, updatedParcel.residentId))
      .limit(1);

    if (resident) {
      await db.insert(notifications).values({
        userId: resident.userId,
        societyId: updatedParcel.societyId,
        title: `Parcel ${updatedParcel.parcelCode} delivered`,
        message: `Handover completed by ${current.fullName} with OTP verification.`,
        channel: 'fcm_simulated',
        isRead: false,
      });
    }

    res.json({ success: true, parcelStatus: 'delivered' });
  } catch (error) {
    console.error('Error completing delivery:', error);
    res.status(500).json({ error: 'Failed to complete delivery.' });
  }
});

apiRouter.post('/staff/report-failure', requireAuth, requireRole('staff'), async (req: AuthRequest, res: Response) => {
  try {
    await ensureSeeded();
    const current = req.currentUser!;
    const staff = await resolveStaffContext(current.id, current.societyId);
    const assignmentId = Number(req.body?.assignmentId);
    const reason = validateNonEmptyString(req.body?.reason, 200);

    if (!Number.isFinite(assignmentId) || !reason) {
      return res.status(400).json({ error: 'Assignment ID and failure reason are required.' });
    }

    const [assignment] = await db
      .select()
      .from(deliveryAssignments)
      .where(and(eq(deliveryAssignments.id, assignmentId), eq(deliveryAssignments.staffId, staff.id)))
      .limit(1);

    if (!assignment) {
      return res.status(404).json({ error: 'Assigned delivery record not found.' });
    }

    await db
      .update(deliveryAssignments)
      .set({ assignmentStatus: 'failed', failureReason: reason })
      .where(eq(deliveryAssignments.id, assignment.id));

    const [updatedParcel] = await db
      .update(parcels)
      .set({ status: 'failed' })
      .where(eq(parcels.id, assignment.parcelId))
      .returning();

    await db.insert(parcelActivityLogs).values({
      parcelId: assignment.parcelId,
      actorUserId: current.id,
      actorName: current.fullName,
      action: 'Delivery Attempt Failed',
      details: `Reason: ${reason}. Parcel returned to ${updatedParcel.storageLocation}.`,
    });

    const [resident] = await db
      .select()
      .from(residents)
      .where(eq(residents.id, updatedParcel.residentId))
      .limit(1);

    if (resident) {
      await db.insert(notifications).values({
        userId: resident.userId,
        societyId: updatedParcel.societyId,
        title: `Attempted delivery for ${updatedParcel.parcelCode} unsuccessful`,
        message: `${reason}. Please select a new delivery slot at your convenience.`,
        channel: 'sms_simulated',
        isRead: false,
      });
    }

    res.json({ success: true, parcelStatus: 'failed' });
  } catch (error) {
    console.error('Error reporting failure:', error);
    res.status(500).json({ error: 'Unable to record delivery exception.' });
  }
});
