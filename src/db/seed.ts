import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  apartments,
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
} from './schema.ts';

export const STANDARD_SLOTS = [
  '10 AM–12 PM',
  '12 PM–2 PM',
  '2 PM–4 PM',
  '4 PM–6 PM',
  '6 PM–8 PM',
  '8 PM–10 PM',
] as const;

let seedPromise: Promise<void> | null = null;
let seededDone = false;

function formatDateOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function ensureSeeded(): Promise<void> {
  if (seededDone) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: societyCount }] = await db.select({ value: count() }).from(societies);
      if (societyCount > 0) {
        seededDone = true;
        return;
      }

      // 1. Societies
      const [prestige, lodha] = await db
        .insert(societies)
        .values([
          {
            name: 'Prestige Lakeside Habitat',
            code: 'PLH-BLR',
            city: 'Bengaluru',
            state: 'Karnataka',
            address: 'Varthur Road, Whitefield, Bengaluru 560087',
            totalTowers: 6,
            totalFlats: 720,
            receivingRoomLocation: 'Tower A Ground Concourse, Vault 01',
          },
          {
            name: 'Lodha Park Marquise',
            code: 'LPM-MUM',
            city: 'Mumbai',
            state: 'Maharashtra',
            address: 'Pandurang Budhkar Marg, Worli, Mumbai 400018',
            totalTowers: 4,
            totalFlats: 480,
            receivingRoomLocation: 'Clubhouse Receiving Bay, Level B1',
          },
        ])
        .returning();

      // 2. Apartments
      const insertedApartments = await db
        .insert(apartments)
        .values([
          { societyId: prestige.id, tower: 'Tower A', floor: 12, flatNumber: 'A-1204', intercomExt: '1204' },
          { societyId: prestige.id, tower: 'Tower A', floor: 8, flatNumber: 'A-0802', intercomExt: '0802' },
          { societyId: prestige.id, tower: 'Tower B', floor: 4, flatNumber: 'B-0405', intercomExt: '2405' },
          { societyId: prestige.id, tower: 'Tower B', floor: 11, flatNumber: 'B-1103', intercomExt: '2103' },
          { societyId: prestige.id, tower: 'Tower C', floor: 9, flatNumber: 'C-0901', intercomExt: '3901' },
          { societyId: prestige.id, tower: 'Tower C', floor: 14, flatNumber: 'C-1402', intercomExt: '3402' },
          { societyId: lodha.id, tower: 'Tower 1', floor: 19, flatNumber: 'T1-1902', intercomExt: '1902' },
        ])
        .returning();

      const aptA1204 = insertedApartments[0];
      const aptA0802 = insertedApartments[1];
      const aptB0405 = insertedApartments[2];
      const aptB1103 = insertedApartments[3];
      const aptC0901 = insertedApartments[4];

      // 3. Users (Resident Demo, Other Residents, Admin Demo, Staff Demo & Additional Staff)
      const insertedUsers = await db
        .insert(users)
        .values([
          {
            uid: 'demo_resident_aarav',
            email: 'aarav.mehta@parceltime.in',
            fullName: 'Aarav Mehta',
            phone: '+91 98450 21409',
            role: 'resident',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'res_priya_nair',
            email: 'priya.nair@parceltime.in',
            fullName: 'Priya Nair',
            phone: '+91 98801 44218',
            role: 'resident',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'res_rohan_kulkarni',
            email: 'rohan.kulkarni@parceltime.in',
            fullName: 'Rohan Kulkarni',
            phone: '+91 99002 78114',
            role: 'resident',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'res_ananya_iyer',
            email: 'ananya.iyer@parceltime.in',
            fullName: 'Ananya Iyer',
            phone: '+91 97411 65092',
            role: 'resident',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'res_vikram_rao',
            email: 'vikram.rao@parceltime.in',
            fullName: 'Vikramaditya Rao',
            phone: '+91 98452 33910',
            role: 'resident',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'demo_admin_meera',
            email: 'meera.deshmukh@parceltime.in',
            fullName: 'Meera Deshmukh',
            phone: '+91 98450 10001',
            role: 'admin',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'demo_staff_rajesh',
            email: 'rajesh.kumar@parceltime.in',
            fullName: 'Rajesh Kumar',
            phone: '+91 97390 11204',
            role: 'staff',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'staff_suresh_babu',
            email: 'suresh.babu@parceltime.in',
            fullName: 'Suresh Babu',
            phone: '+91 97390 11208',
            role: 'staff',
            isActive: true,
            societyId: prestige.id,
          },
          {
            uid: 'staff_karthik_reddy',
            email: 'karthik.reddy@parceltime.in',
            fullName: 'Karthik Reddy',
            phone: '+91 97390 11215',
            role: 'staff',
            isActive: true,
            societyId: prestige.id,
          },
        ])
        .returning();

      const userAarav = insertedUsers[0];
      const userPriya = insertedUsers[1];
      const userRohan = insertedUsers[2];
      const userAnanya = insertedUsers[3];
      const userVikram = insertedUsers[4];
      const userAdmin = insertedUsers[5];
      const userStaffRajesh = insertedUsers[6];
      const userStaffSuresh = insertedUsers[7];
      const userStaffKarthik = insertedUsers[8];

      // 4. Residents
      const insertedResidents = await db
        .insert(residents)
        .values([
          {
            userId: userAarav.id,
            societyId: prestige.id,
            apartmentId: aptA1204.id,
            preferredSlot: '6 PM–8 PM',
            notificationsEnabled: true,
            smsAlertsEnabled: true,
          },
          {
            userId: userPriya.id,
            societyId: prestige.id,
            apartmentId: aptA0802.id,
            preferredSlot: '4 PM–6 PM',
            notificationsEnabled: true,
            smsAlertsEnabled: true,
          },
          {
            userId: userRohan.id,
            societyId: prestige.id,
            apartmentId: aptB0405.id,
            preferredSlot: '8 PM–10 PM',
            notificationsEnabled: true,
            smsAlertsEnabled: false,
          },
          {
            userId: userAnanya.id,
            societyId: prestige.id,
            apartmentId: aptC0901.id,
            preferredSlot: '12 PM–2 PM',
            notificationsEnabled: true,
            smsAlertsEnabled: true,
          },
          {
            userId: userVikram.id,
            societyId: prestige.id,
            apartmentId: aptB1103.id,
            preferredSlot: '6 PM–8 PM',
            notificationsEnabled: true,
            smsAlertsEnabled: true,
          },
        ])
        .returning();

      const resAarav = insertedResidents[0];
      const resPriya = insertedResidents[1];
      const resRohan = insertedResidents[2];
      const resAnanya = insertedResidents[3];
      const resVikram = insertedResidents[4];

      // 5. Delivery Staff
      const insertedStaff = await db
        .insert(deliveryStaff)
        .values([
          {
            userId: userStaffRajesh.id,
            societyId: prestige.id,
            employeeCode: 'PT-STF-101',
            assignedTowers: 'Tower A, Tower B',
            shiftWindow: '10 AM–8 PM',
            status: 'available',
          },
          {
            userId: userStaffSuresh.id,
            societyId: prestige.id,
            employeeCode: 'PT-STF-102',
            assignedTowers: 'Tower B, Tower C',
            shiftWindow: '12 PM–10 PM',
            status: 'on_route',
          },
          {
            userId: userStaffKarthik.id,
            societyId: prestige.id,
            employeeCode: 'PT-STF-103',
            assignedTowers: 'Tower A, Tower C',
            shiftWindow: '10 AM–6 PM',
            status: 'available',
          },
        ])
        .returning();

      const staffRajesh = insertedStaff[0];
      const staffSuresh = insertedStaff[1];

      // 6. Delivery Schedules (Today + Next 2 Days)
      const todayStr = formatDateOffset(0);
      const tomorrowStr = formatDateOffset(1);
      const dayAfterStr = formatDateOffset(2);

      const scheduleRows: Array<{
        societyId: number;
        slotDate: string;
        slotLabel: string;
        maxCapacity: number;
        bookedCount: number;
        isBlocked: boolean;
      }> = [];

      for (const dateStr of [todayStr, tomorrowStr, dayAfterStr]) {
        STANDARD_SLOTS.forEach((slotLabel, idx) => {
          const bookedCount =
            dateStr === todayStr
              ? idx === 4
                ? 9
                : idx === 3
                ? 7
                : idx === 0
                ? 11
                : 3
              : idx === 4
              ? 4
              : 1;
          scheduleRows.push({
            societyId: prestige.id,
            slotDate: dateStr,
            slotLabel,
            maxCapacity: 12,
            bookedCount,
            isBlocked: false,
          });
        });
      }

      const insertedSchedules = await db
        .insert(deliverySchedules)
        .values(scheduleRows)
        .returning();

      const todayEveningSlot =
        insertedSchedules.find((s) => s.slotDate === todayStr && s.slotLabel === '6 PM–8 PM') ||
        insertedSchedules[4];
      const todayAfternoonSlot =
        insertedSchedules.find((s) => s.slotDate === todayStr && s.slotLabel === '4 PM–6 PM') ||
        insertedSchedules[3];
      const tomorrowMorningSlot =
        insertedSchedules.find((s) => s.slotDate === tomorrowStr && s.slotLabel === '10 AM–12 PM') ||
        insertedSchedules[6];

      const now = new Date();
      const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);

      // 7. Realistic Parcels
      const insertedParcels = await db
        .insert(parcels)
        .values([
          {
            parcelCode: 'PT-BLR-8491',
            societyId: prestige.id,
            residentId: resAarav.id,
            apartmentId: aptA1204.id,
            courierName: 'Blue Dart',
            trackingNumber: 'BD772910482IN',
            category: 'Electronics Box',
            weightKg: '1.85',
            storageLocation: 'Rack A-14',
            receivedByStaffName: 'Meera Deshmukh',
            status: 'stored',
            arrivedAt: hoursAgo(3),
            notes: 'Fragile seal intact at gate receiving bay.',
          },
          {
            parcelCode: 'PT-BLR-8492',
            societyId: prestige.id,
            residentId: resAarav.id,
            apartmentId: aptA1204.id,
            courierName: 'Amazon Logistics',
            trackingNumber: 'AMZ490128374IN',
            category: 'Household Package',
            weightKg: '2.40',
            storageLocation: 'Rack A-16',
            receivedByStaffName: 'Meera Deshmukh',
            status: 'scheduled',
            arrivedAt: hoursAgo(6),
            notes: 'Scheduled for evening doorstep handover.',
          },
          {
            parcelCode: 'PT-BLR-8488',
            societyId: prestige.id,
            residentId: resAarav.id,
            apartmentId: aptA1204.id,
            courierName: 'Delhivery',
            trackingNumber: 'DLV883920194',
            category: 'Apparel Parcel',
            weightKg: '0.65',
            storageLocation: 'Bay B-02',
            receivedByStaffName: 'Rajesh Kumar',
            status: 'out_for_delivery',
            arrivedAt: hoursAgo(10),
            notes: 'Dispatched with concierge Rajesh Kumar.',
          },
          {
            parcelCode: 'PT-BLR-8461',
            societyId: prestige.id,
            residentId: resAarav.id,
            apartmentId: aptA1204.id,
            courierName: 'Ekart Logistics',
            trackingNumber: 'EKT204981110',
            category: 'Books & Stationery',
            weightKg: '1.10',
            storageLocation: 'Rack C-04',
            receivedByStaffName: 'Meera Deshmukh',
            status: 'delivered',
            arrivedAt: hoursAgo(42),
            deliveredAt: hoursAgo(36),
            notes: 'OTP verified at doorstep.',
          },
          {
            parcelCode: 'PT-BLR-8455',
            societyId: prestige.id,
            residentId: resAarav.id,
            apartmentId: aptA1204.id,
            courierName: 'DTDC',
            trackingNumber: 'DTDC901847221',
            category: 'Document Envelope',
            weightKg: '0.25',
            storageLocation: 'Secure Drawer S-03',
            receivedByStaffName: 'Meera Deshmukh',
            status: 'delivered',
            arrivedAt: hoursAgo(70),
            deliveredAt: hoursAgo(64),
            notes: 'Signed & OTP verified.',
          },
          {
            parcelCode: 'PT-BLR-8493',
            societyId: prestige.id,
            residentId: resPriya.id,
            apartmentId: aptA0802.id,
            courierName: 'Nykaa / Xpressbees',
            trackingNumber: 'XPB558291044',
            category: 'Personal Care Box',
            weightKg: '0.90',
            storageLocation: 'Rack A-08',
            receivedByStaffName: 'Meera Deshmukh',
            status: 'scheduled',
            arrivedAt: hoursAgo(5),
            notes: 'Resident requested contactless bell ring.',
          },
          {
            parcelCode: 'PT-BLR-8494',
            societyId: prestige.id,
            residentId: resRohan.id,
            apartmentId: aptB0405.id,
            courierName: 'Blue Dart',
            trackingNumber: 'BD772999102IN',
            category: 'Documents & Banking',
            weightKg: '0.15',
            storageLocation: 'Secure Drawer S-01',
            receivedByStaffName: 'Meera Deshmukh',
            status: 'stored',
            arrivedAt: hoursAgo(2),
            notes: 'Aadhaar-linked bank kit, requires OTP.',
          },
          {
            parcelCode: 'PT-BLR-8485',
            societyId: prestige.id,
            residentId: resAnanya.id,
            apartmentId: aptC0901.id,
            courierName: 'Delhivery',
            trackingNumber: 'DLV774102938',
            category: 'Kitchen Appliance',
            weightKg: '4.50',
            storageLocation: 'Heavy Bay H-02',
            receivedByStaffName: 'Suresh Babu',
            status: 'failed',
            arrivedAt: hoursAgo(26),
            notes: 'Door locked during 2 PM–4 PM attempt.',
          },
          {
            parcelCode: 'PT-BLR-8495',
            societyId: prestige.id,
            residentId: resVikram.id,
            apartmentId: aptB1103.id,
            courierName: 'Amazon Logistics',
            trackingNumber: 'AMZ661920445IN',
            category: 'Grocery & Pantry',
            weightKg: '3.20',
            storageLocation: 'Cold-Safe C-01',
            receivedByStaffName: 'Rajesh Kumar',
            status: 'scheduled',
            arrivedAt: hoursAgo(4),
            notes: 'Chilled storage bay active.',
          },
        ])
        .returning();

      const pStored = insertedParcels[0];
      const pScheduledAarav = insertedParcels[1];
      const pOutAarav = insertedParcels[2];
      const pDelivered1 = insertedParcels[3];
      const pDelivered2 = insertedParcels[4];
      const pScheduledPriya = insertedParcels[5];
      const pFailedAnanya = insertedParcels[7];
      const pScheduledVikram = insertedParcels[8];

      // 8. Delivery Assignments
      const insertedAssignments = await db
        .insert(deliveryAssignments)
        .values([
          {
            parcelId: pScheduledAarav.id,
            scheduleId: todayEveningSlot.id,
            staffId: staffRajesh.id,
            slotDate: todayStr,
            slotLabel: '6 PM–8 PM',
            assignmentStatus: 'assigned',
          },
          {
            parcelId: pOutAarav.id,
            scheduleId: todayAfternoonSlot.id,
            staffId: staffRajesh.id,
            slotDate: todayStr,
            slotLabel: '4 PM–6 PM',
            assignmentStatus: 'in_transit',
          },
          {
            parcelId: pScheduledPriya.id,
            scheduleId: todayEveningSlot.id,
            staffId: staffRajesh.id,
            slotDate: todayStr,
            slotLabel: '6 PM–8 PM',
            assignmentStatus: 'assigned',
          },
          {
            parcelId: pScheduledVikram.id,
            scheduleId: tomorrowMorningSlot.id,
            staffId: staffSuresh.id,
            slotDate: tomorrowStr,
            slotLabel: '10 AM–12 PM',
            assignmentStatus: 'assigned',
          },
          {
            parcelId: pFailedAnanya.id,
            scheduleId: todayAfternoonSlot.id,
            staffId: staffSuresh.id,
            slotDate: todayStr,
            slotLabel: '2 PM–4 PM',
            assignmentStatus: 'failed',
            failureReason: 'Resident unavailable / door locked on first visit',
          },
          {
            parcelId: pDelivered1.id,
            scheduleId: todayEveningSlot.id,
            staffId: staffRajesh.id,
            slotDate: formatDateOffset(-1),
            slotLabel: '6 PM–8 PM',
            assignmentStatus: 'completed',
            completedAt: hoursAgo(36),
          },
        ])
        .returning();

      const assignScheduledAarav = insertedAssignments[0];
      const assignOutAarav = insertedAssignments[1];
      const assignScheduledPriya = insertedAssignments[2];
      const assignScheduledVikram = insertedAssignments[3];

      // 9. OTP Verifications
      const expiresTomorrow = new Date(now.getTime() + 48 * 60 * 60 * 1000);
      await db.insert(otpVerifications).values([
        {
          parcelId: pScheduledAarav.id,
          assignmentId: assignScheduledAarav.id,
          otpCode: '482910',
          isVerified: false,
          expiresAt: expiresTomorrow,
        },
        {
          parcelId: pOutAarav.id,
          assignmentId: assignOutAarav.id,
          otpCode: '739204',
          isVerified: false,
          expiresAt: expiresTomorrow,
        },
        {
          parcelId: pScheduledPriya.id,
          assignmentId: assignScheduledPriya.id,
          otpCode: '615048',
          isVerified: false,
          expiresAt: expiresTomorrow,
        },
        {
          parcelId: pScheduledVikram.id,
          assignmentId: assignScheduledVikram.id,
          otpCode: '920411',
          isVerified: false,
          expiresAt: expiresTomorrow,
        },
      ]);

      // 10. Activity Logs
      await db.insert(parcelActivityLogs).values([
        {
          parcelId: pStored.id,
          actorUserId: userAdmin.id,
          actorName: 'Meera Deshmukh',
          action: 'Parcel Logged at Receiving Room',
          details: 'Received from Blue Dart (BD772910482IN) and placed in Rack A-14.',
          createdAt: hoursAgo(3),
        },
        {
          parcelId: pScheduledAarav.id,
          actorUserId: userAdmin.id,
          actorName: 'Meera Deshmukh',
          action: 'Parcel Logged at Receiving Room',
          details: 'Received from Amazon Logistics (AMZ490128374IN) and placed in Rack A-16.',
          createdAt: hoursAgo(6),
        },
        {
          parcelId: pScheduledAarav.id,
          actorUserId: userAarav.id,
          actorName: 'Aarav Mehta',
          action: 'Doorstep Delivery Scheduled',
          details: `Resident booked ${todayStr} · 6 PM–8 PM slot. OTP generated.`,
          createdAt: hoursAgo(4),
        },
        {
          parcelId: pOutAarav.id,
          actorUserId: userStaffRajesh.id,
          actorName: 'Rajesh Kumar',
          action: 'Out for Doorstep Delivery',
          details: 'Scanned from Bay B-02 for Tower A-1204 handover.',
          createdAt: hoursAgo(1),
        },
        {
          parcelId: pDelivered1.id,
          actorUserId: userStaffRajesh.id,
          actorName: 'Rajesh Kumar',
          action: 'Delivered & OTP Verified',
          details: 'Handover verified via 6-digit resident OTP at Flat A-1204.',
          createdAt: hoursAgo(36),
        },
        {
          parcelId: pDelivered2.id,
          actorUserId: userStaffRajesh.id,
          actorName: 'Rajesh Kumar',
          action: 'Delivered & OTP Verified',
          details: 'Handover verified via 6-digit resident OTP at Flat A-1204.',
          createdAt: hoursAgo(64),
        },
      ]);

      // 11. Notifications
      await db.insert(notifications).values([
        {
          userId: userAarav.id,
          societyId: prestige.id,
          title: 'Parcel PT-BLR-8491 arrived at Tower A Concourse',
          message: 'Blue Dart parcel (BD772910482IN) is secured in Rack A-14. Select a doorstep delivery slot.',
          channel: 'fcm_simulated',
          isRead: false,
          createdAt: hoursAgo(3),
        },
        {
          userId: userAarav.id,
          societyId: prestige.id,
          title: 'Rajesh Kumar is out for delivery with PT-BLR-8488',
          message: 'Your Delhivery parcel is en route to A-1204. Share OTP 739204 upon arrival.',
          channel: 'in_app',
          isRead: false,
          createdAt: hoursAgo(1),
        },
        {
          userId: userAarav.id,
          societyId: prestige.id,
          title: 'Slot confirmed for PT-BLR-8492 (6 PM–8 PM)',
          message: 'Your Amazon Logistics parcel is scheduled for tonight 6 PM–8 PM. Handover OTP: 482910.',
          channel: 'sms_simulated',
          isRead: true,
          createdAt: hoursAgo(4),
        },
        {
          userId: userAdmin.id,
          societyId: prestige.id,
          title: 'Failed handover reported on PT-BLR-8485',
          message: 'C-0901 (Ananya Iyer) marked unavailable during 2 PM–4 PM slot. Ready for rescheduling.',
          channel: 'in_app',
          isRead: false,
          createdAt: hoursAgo(2),
        },
      ]);

      seededDone = true;
    } catch (error) {
      seedPromise = null;
      console.error('Database seeding failed:', error);
      throw new Error('Unable to initialize ParcelTime data.', { cause: error });
    }
  })();

  return seedPromise;
}

export async function getDefaultSocietyId(): Promise<number> {
  await ensureSeeded();
  const [soc] = await db.select().from(societies).limit(1);
  return soc.id;
}

export async function getUserProfileByUid(uid: string) {
  await ensureSeeded();
  const [user] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  return user || null;
}
