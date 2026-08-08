/**
 * SckoolSuite Parent App — API types
 *
 * These mirror the response shapes of the parent API routes in the
 * sckoolsuite web repo. Keep them in sync when the web API changes.
 */

// ── Auth ──────────────────────────────────────────────────────────────────

export interface MobileLoginResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: string;
    avatarUrl: string;
    schoolId: string | null;
    mustChangePassword: boolean;
  };
}

// ── School discovery ───────────────────────────────────────────────────────

export interface SchoolInfo {
  schoolName: string;
  logoUrl: string | null;
  themeColor: string;
  currency: string;
  featureFlags: {
    safepickup: boolean;
    birthdays: boolean;
    bookshop: boolean;
    lms: boolean;
    admissions: boolean;
  };
  minMobileAppVersion: string;
  latestMobileAppVersion: string;
}

export interface SchoolCodeResolve {
  apiBaseUrl: string;
  schoolName: string;
  logoUrl: string | null;
  region: string | null;
}

// ── Profile ────────────────────────────────────────────────────────────────

export interface Child {
  id: number;
  name: string;
  email: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  gender: string;
  dateOfBirth: string | null;
  age: number;
  className: string | null;
  sportHouse: string | null;
  coCurricular: string | null;
  responsibilities: string | null;
}

export interface ParentProfile {
  name: string;
  email: string;
  phone: string;
  address: string;
  emergencyContact: string;
  title: string;
  occupation: string;
  employerName: string;
  workAddress: string;
  workPhone: string;
  homeAddress: string;
  idDocumentType: string;
  idDocumentNumber: string;
  userPhone: string;
  children: Child[];
}

// ── Timetable ─────────────────────────────────────────────────────────────

export interface TimetableChild {
  id: number;
  name: string;
  className: string | null;
}

export interface TimetableResponse {
  children: TimetableChild[];
  timetables: Array<{
    studentId: number;
    studentName: string;
    className: string | null;
    armName: string | null;
    timetables: any;
  }>;
  days: string[];
}

// ── Attendance ─────────────────────────────────────────────────────────────

export interface AttendanceNotifyResponse {
  ok: true;
  message: string;
}

// ── Bills & Invoices ───────────────────────────────────────────────────────

export interface BillOptional {
  id: number;
  name: string;
  category: string;
  groupName: string | null;
  amount: number;
  baseAmount: number;
  concessionName: string | null;
  invoiceItemId: number | null;
}

export interface BillOptionalsResponse {
  optionals: BillOptional[];
}

export interface ContestResponse {
  ok: true;
  contest: any;
  contests?: any[];
}

export interface BillContestListResponse {
  contests: any[];
}

export interface OptionalOptInResponse {
  ok: true;
  pendingApproval: true;
  requested: Array<{ feeItemId: number; name: string; amount: number }>;
  contestStatus: string;
  message: string;
}

// ── Payments ───────────────────────────────────────────────────────────────

export interface PaymentNotifyResponse {
  ok: true;
}

// ── Bookshop ───────────────────────────────────────────────────────────────

export interface BookshopAssignment {
  id: number;
  itemName: string;
  categoryName: string;
  description: string | null;
  studentId: number;
  studentName: string;
  className: string | null;
  sessionName: string;
  quantity: number;
  quantityIssued: number;
  status: string;
  issuedAt: string | null;
  salesPrice: number;
  total: number;
  isPaid: boolean;
  notes: string | null;
}

export interface BookshopResponse {
  assignments: BookshopAssignment[];
}

// ── SafePickup ─────────────────────────────────────────────────────────────

export interface Guardian {
  id: number;
  studentId: number;
  studentName: string;
  relationship: string;
  isPrimary: boolean;
  isRestricted: boolean;
  restrictedNote: string | null;
  parentName: string | null;
  parentPhone: string | null;
  photoUrl: string | null;
}

export interface GuardiansResponse {
  guardians: Guardian[];
}

export interface PickupToken {
  id: number;
  token: string;
  studentId: number;
  studentName: string;
  className: string | null;
  status: string;
  pickupType: string;
  earlyPickup: boolean;
  restrictedPersonFlagged: boolean;
  delegatedGuardianName: string | null;
  initiatedAt: string;
  verifiedAt: string | null;
  expiresAt: string;
  pickupPersonName: string | null;
  pickupPersonPhone: string | null;
}

export interface PickupTokensResponse {
  tokens: PickupToken[];
}

export interface PickupTokenCreateResponse {
  ok: true;
  token: {
    id: number;
    token: string;
    studentId: number;
    studentName: string;
    status: string;
    initiatedAt: string;
    expiresAt: string;
    pickupPersonName: string | null;
    pickupPersonPhone: string | null;
  };
}

export interface PickupPerson {
  id: number;
  name: string;
  phone: string | null;
  relationship: string | null;
  notes: string | null;
  token: string;
  status: string;
  studentId: number;
  studentName: string;
  className: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  pickupCount: number;
}

export interface PickupPersonsResponse {
  persons: PickupPerson[];
}

export interface PickupPersonCreateResponse {
  ok: true;
  person: {
    id: number;
    name: string;
    phone: string | null;
    relationship: string | null;
    notes: string | null;
    token: string;
    status: string;
    studentId: number;
    lastUsedAt: string | null;
    createdAt: string;
  };
}

// ── Messages ───────────────────────────────────────────────────────────────

export interface Message {
  id: number;
  recipient: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface MessageCreateResponse {
  ok: true;
  message: Message;
}

// ── Complaints ─────────────────────────────────────────────────────────────

export interface Complaint {
  id: number;
  category: string;
  subject: string;
  complaint: string;
  status: string;
  resolutionNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintCreateResponse {
  ok: true;
  complaint: Complaint;
}

// ── Change Requests ────────────────────────────────────────────────────────

export interface ChangeRequest {
  id: string;
  type: "NAME_CHANGE" | "CHILD_EDIT" | "GUARDIAN_BIO";
  requestData: any;
  status: string;
  createdAt: string;
}

export interface ChangeRequestsResponse {
  requests: ChangeRequest[];
}

export interface ChangeRequestCreateResponse {
  ok: true;
  id: string;
}

// ── Documents ──────────────────────────────────────────────────────────────

export interface IssuedDocument {
  id: number;
  title: string;
  documentType: string;
  typeLabel: string;
  status: string;
  parentDownloadable: boolean;
  fileUrl: string | null;
  templateName: string | null;
  studentName: string;
  studentId: number;
  createdAt: string;
}

export interface IssuedDocsResponse {
  documents: IssuedDocument[];
}

// ── Surveys ────────────────────────────────────────────────────────────────

export interface Survey {
  id: number;
  title: string;
  description: string;
  status: string;
  questions: SurveyQuestion[];
  hasResponded: boolean;
}

export interface SurveyQuestion {
  id: number;
  text: string;
  type: "TEXT" | "RATING" | "MULTIPLE_CHOICE";
  options: string[];
  required: boolean;
}

// ── Results ────────────────────────────────────────────────────────────────

export interface ResultSummary {
  id: number;
  studentName: string;
  sessionName: string;
  termName: string;
  className: string | null;
  overallScore: number;
  overallGrade: string | null;
  position: string | null;
  publishedAt: string | null;
}

// ── LMS ────────────────────────────────────────────────────────────────────

export interface LMSAssignment {
  id: number;
  title: string;
  subjectName: string;
  className: string | null;
  dueDate: string | null;
  status: string;
  description: string | null;
}

// ── Calendar ───────────────────────────────────────────────────────────────

export interface CalendarEvent {
  id: number;
  title: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  eventType: string;
  isHoliday: boolean;
}

// ── Generic ────────────────────────────────────────────────────────────────

export interface ApiError {
  error: string;
  message?: string;
}

export interface OkResponse {
  ok: true;
}
