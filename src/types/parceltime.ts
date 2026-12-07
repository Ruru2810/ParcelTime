export type UserRole = 'resident' | 'admin' | 'staff';

export type PublicRoute =
  | 'landing'
  | 'how-it-works'
  | 'features'
  | 'societies'
  | 'security'
  | 'contact'
  | 'login'
  | 'register'
  | 'staff-login';

export interface Society {
  id: number;
  name: string;
  code: string;
  city: string;
  state: string;
  address: string;
  totalTowers: number;
  totalFlats: number;
  receivingRoomLocation: string;
}

export interface Apartment {
  id: number;
  societyId: number;
  tower: string;
  floor: number;
  flatNumber: string;
  intercomExt: string | null;
}

export interface AuthUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  societyId: number | null;
  isDemoSession?: boolean;
}

export interface ResidentProfile {
  id: number;
  userId: number;
  societyId: number;
  apartmentId: number;
  preferredSlot: string | null;
  notificationsEnabled: boolean;
  smsAlertsEnabled: boolean;
}

export interface StaffProfile {
  id: number;
  userId: number;
  societyId: number;
  employeeCode: string;
  assignedTowers: string;
  shiftWindow: string;
  status: 'available' | 'on_route' | 'off_duty';
}

export interface ParcelAssignment {
  id: number;
  parcelId: number;
  scheduleId: number | null;
  staffId: number | null;
  slotDate: string;
  slotLabel: string;
  assignmentStatus: 'assigned' | 'in_transit' | 'completed' | 'failed' | 'cancelled';
  failureReason: string | null;
  assignedAt: string;
  completedAt: string | null;
}

export interface OtpRecord {
  id: number;
  parcelId: number;
  assignmentId: number;
  otpCode: string;
  isVerified: boolean;
  expiresAt: string;
  verifiedAt: string | null;
}

export interface ParcelActivityLog {
  id: number;
  parcelId: number;
  actorUserId: number | null;
  actorName: string;
  action: string;
  details: string;
  createdAt: string;
}

export interface EnrichedParcel {
  id: number;
  parcelCode: string;
  societyId: number;
  residentId: number;
  apartmentId: number;
  courierName: string;
  trackingNumber: string;
  category: string;
  weightKg: string | null;
  storageLocation: string;
  receivedByStaffName: string;
  status: 'received' | 'stored' | 'scheduled' | 'out_for_delivery' | 'delivered' | 'failed' | 'rescheduled';
  arrivedAt: string;
  deliveredAt: string | null;
  notes: string | null;
  assignment?: ParcelAssignment | null;
  otp?: OtpRecord | null;
  staff?: {
    staffId: number;
    fullName: string;
    phone: string | null;
    employeeCode: string;
  } | null;
  residentName?: string;
  residentEmail?: string;
  residentPhone?: string | null;
  tower?: string;
  flatNumber?: string;
  history?: ParcelActivityLog[];
}

export interface DeliverySlotAvailability {
  id: number;
  slotDate: string;
  slotLabel: string;
  maxCapacity: number;
  bookedCount: number;
  remainingCapacity: number;
  isBlocked: boolean;
  availabilityStatus: string;
}

export interface AppNotification {
  id: number;
  userId: number;
  title: string;
  message: string;
  channel: string;
  isRead: boolean;
  createdAt: string;
}

export interface StaffAssignmentItem {
  assignmentId: number;
  parcelId: number;
  parcelCode: string;
  courierName: string;
  trackingNumber: string;
  category: string;
  storageLocation: string;
  parcelStatus: string;
  assignmentStatus: 'assigned' | 'in_transit' | 'completed' | 'failed';
  slotDate: string;
  slotLabel: string;
  failureReason: string | null;
  tower: string;
  floor: number;
  flatNumber: string;
  intercomExt: string | null;
  residentName: string;
  residentPhone: string | null;
  completedAt: string | null;
}
