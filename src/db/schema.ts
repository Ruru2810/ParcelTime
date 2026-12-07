import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const societies = pgTable('societies', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  address: text('address').notNull(),
  totalTowers: integer('total_towers').notNull().default(4),
  totalFlats: integer('total_flats').notNull().default(480),
  receivingRoomLocation: text('receiving_room_location').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const apartments = pgTable('apartments', {
  id: serial('id').primaryKey(),
  societyId: integer('society_id')
    .references(() => societies.id)
    .notNull(),
  tower: text('tower').notNull(),
  floor: integer('floor').notNull(),
  flatNumber: text('flat_number').notNull(),
  intercomExt: text('intercom_ext'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  role: text('role').notNull().default('resident'), // 'resident' | 'admin' | 'staff'
  isActive: boolean('is_active').notNull().default(true),
  societyId: integer('society_id').references(() => societies.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const residents = pgTable('residents', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  societyId: integer('society_id')
    .references(() => societies.id)
    .notNull(),
  apartmentId: integer('apartment_id')
    .references(() => apartments.id)
    .notNull(),
  preferredSlot: text('preferred_slot').default('6 PM–8 PM'),
  notificationsEnabled: boolean('notifications_enabled').notNull().default(true),
  smsAlertsEnabled: boolean('sms_alerts_enabled').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const deliveryStaff = pgTable('delivery_staff', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  societyId: integer('society_id')
    .references(() => societies.id)
    .notNull(),
  employeeCode: text('employee_code').notNull().unique(),
  assignedTowers: text('assigned_towers').notNull(),
  shiftWindow: text('shift_window').notNull().default('10 AM–10 PM'),
  status: text('status').notNull().default('available'), // 'available' | 'on_route' | 'off_duty'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parcels = pgTable('parcels', {
  id: serial('id').primaryKey(),
  parcelCode: text('parcel_code').notNull().unique(),
  societyId: integer('society_id')
    .references(() => societies.id)
    .notNull(),
  residentId: integer('resident_id')
    .references(() => residents.id)
    .notNull(),
  apartmentId: integer('apartment_id')
    .references(() => apartments.id)
    .notNull(),
  courierName: text('courier_name').notNull(),
  trackingNumber: text('tracking_number').notNull(),
  category: text('category').notNull().default('E-Commerce Box'),
  weightKg: numeric('weight_kg', { precision: 5, scale: 2 }).default('1.20'),
  storageLocation: text('storage_location').notNull(),
  receivedByStaffName: text('received_by_staff_name').notNull(),
  status: text('status').notNull().default('stored'), // 'received' | 'stored' | 'scheduled' | 'out_for_delivery' | 'delivered' | 'failed' | 'rescheduled'
  arrivedAt: timestamp('arrived_at').defaultNow().notNull(),
  deliveredAt: timestamp('delivered_at'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const deliverySchedules = pgTable('delivery_schedules', {
  id: serial('id').primaryKey(),
  societyId: integer('society_id')
    .references(() => societies.id)
    .notNull(),
  slotDate: text('slot_date').notNull(), // YYYY-MM-DD
  slotLabel: text('slot_label').notNull(), // e.g., '10 AM–12 PM'
  maxCapacity: integer('max_capacity').notNull().default(12),
  bookedCount: integer('booked_count').notNull().default(0),
  isBlocked: boolean('is_blocked').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const deliveryAssignments = pgTable('delivery_assignments', {
  id: serial('id').primaryKey(),
  parcelId: integer('parcel_id')
    .references(() => parcels.id)
    .notNull(),
  scheduleId: integer('schedule_id').references(() => deliverySchedules.id),
  staffId: integer('staff_id').references(() => deliveryStaff.id),
  slotDate: text('slot_date').notNull(),
  slotLabel: text('slot_label').notNull(),
  assignmentStatus: text('assignment_status').notNull().default('assigned'), // 'assigned' | 'in_transit' | 'completed' | 'failed' | 'cancelled'
  failureReason: text('failure_reason'),
  assignedAt: timestamp('assigned_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

export const otpVerifications = pgTable('otp_verifications', {
  id: serial('id').primaryKey(),
  parcelId: integer('parcel_id')
    .references(() => parcels.id)
    .notNull(),
  assignmentId: integer('assignment_id')
    .references(() => deliveryAssignments.id)
    .notNull(),
  otpCode: text('otp_code').notNull(),
  isVerified: boolean('is_verified').notNull().default(false),
  expiresAt: timestamp('expires_at').notNull(),
  verifiedAt: timestamp('verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  societyId: integer('society_id').references(() => societies.id),
  title: text('title').notNull(),
  message: text('message').notNull(),
  channel: text('channel').notNull().default('in_app'), // 'in_app' | 'fcm_simulated' | 'sms_simulated'
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const parcelActivityLogs = pgTable('parcel_activity_logs', {
  id: serial('id').primaryKey(),
  parcelId: integer('parcel_id')
    .references(() => parcels.id)
    .notNull(),
  actorUserId: integer('actor_user_id').references(() => users.id),
  actorName: text('actor_name').notNull(),
  action: text('action').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const contactInquiries = pgTable('contact_inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  societyName: text('society_name').notNull(),
  city: text('city').notNull(),
  totalUnits: integer('total_units').notNull().default(200),
  message: text('message').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle ORM Relations
export const societiesRelations = relations(societies, ({ many }) => ({
  apartments: many(apartments),
  users: many(users),
  residents: many(residents),
  parcels: many(parcels),
  staff: many(deliveryStaff),
}));

export const apartmentsRelations = relations(apartments, ({ one, many }) => ({
  society: one(societies, {
    fields: [apartments.societyId],
    references: [societies.id],
  }),
  residents: many(residents),
  parcels: many(parcels),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  society: one(societies, {
    fields: [users.societyId],
    references: [societies.id],
  }),
  residentProfile: one(residents, {
    fields: [users.id],
    references: [residents.userId],
  }),
  staffProfile: one(deliveryStaff, {
    fields: [users.id],
    references: [deliveryStaff.userId],
  }),
  notifications: many(notifications),
}));

export const residentsRelations = relations(residents, ({ one, many }) => ({
  user: one(users, {
    fields: [residents.userId],
    references: [users.id],
  }),
  society: one(societies, {
    fields: [residents.societyId],
    references: [societies.id],
  }),
  apartment: one(apartments, {
    fields: [residents.apartmentId],
    references: [apartments.id],
  }),
  parcels: many(parcels),
}));

export const deliveryStaffRelations = relations(deliveryStaff, ({ one, many }) => ({
  user: one(users, {
    fields: [deliveryStaff.userId],
    references: [users.id],
  }),
  society: one(societies, {
    fields: [deliveryStaff.societyId],
    references: [societies.id],
  }),
  assignments: many(deliveryAssignments),
}));

export const parcelsRelations = relations(parcels, ({ one, many }) => ({
  society: one(societies, {
    fields: [parcels.societyId],
    references: [societies.id],
  }),
  resident: one(residents, {
    fields: [parcels.residentId],
    references: [residents.id],
  }),
  apartment: one(apartments, {
    fields: [parcels.apartmentId],
    references: [apartments.id],
  }),
  assignments: many(deliveryAssignments),
  otps: many(otpVerifications),
  activityLogs: many(parcelActivityLogs),
}));

export const deliveryAssignmentsRelations = relations(deliveryAssignments, ({ one }) => ({
  parcel: one(parcels, {
    fields: [deliveryAssignments.parcelId],
    references: [parcels.id],
  }),
  schedule: one(deliverySchedules, {
    fields: [deliveryAssignments.scheduleId],
    references: [deliverySchedules.id],
  }),
  staff: one(deliveryStaff, {
    fields: [deliveryAssignments.staffId],
    references: [deliveryStaff.id],
  }),
}));

export const otpVerificationsRelations = relations(otpVerifications, ({ one }) => ({
  parcel: one(parcels, {
    fields: [otpVerifications.parcelId],
    references: [parcels.id],
  }),
  assignment: one(deliveryAssignments, {
    fields: [otpVerifications.assignmentId],
    references: [deliveryAssignments.id],
  }),
}));

export const parcelActivityLogsRelations = relations(parcelActivityLogs, ({ one }) => ({
  parcel: one(parcels, {
    fields: [parcelActivityLogs.parcelId],
    references: [parcels.id],
  }),
}));
