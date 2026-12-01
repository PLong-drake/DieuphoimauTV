export type UserRole = "partner" | "lab";

export type CaseStatus =
  | "SUBMITTED"
  | "RECEIVED"
  | "PROCESSING"
  | "ANALYZING"
  | "COMPLETED"
  | "REJECTED";

export type SampleCondition = "ACCEPTABLE" | "REJECTED" | null;

export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  organization_name: string;
  phone: string;
}

export interface TestCatalogItem {
  id: number;
  test_code: string;
  test_name: string;
  category: string;
  tube_type: string;
  base_price: number;
  custom_price?: number | null;
  effective_price: number;
  turnaround_hours: number;
}

export interface CaseTest {
  id: number;
  case_id: number;
  test_code: string;
  test_name: string;
  tube_type: string;
  unit_price: number;
  is_completed: number;
  completed_at: string | null;
}

export interface CaseEvent {
  id: number;
  case_id: number;
  event_type: string;
  title: string;
  description: string | null;
  actor_name: string;
  created_at: string;
}

export interface ResultFile {
  id: number;
  case_id: number;
  file_name: string;
  stored_path: string;
  mime_type: string;
  file_size: number;
  uploaded_by: string;
  uploaded_at: string;
}

export interface LabCase {
  id: number;
  case_code: string;
  partner_id: number;
  partner_name?: string;
  patient_name: string;
  patient_dob: string;
  patient_gender: string;
  sample_type: string;
  sample_condition: SampleCondition;
  rejection_reason: string | null;
  sample_received_at: string | null;
  status: CaseStatus;
  total_price: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  tests?: CaseTest[];
  events?: CaseEvent[];
  results?: ResultFile[];
  test_count?: number;
  completed_test_count?: number;
  result_count?: number;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  case_id: number | null;
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

export const CASE_STEPS: { key: CaseStatus; label: string; shortLabel: string }[] = [
  { key: "SUBMITTED", label: "Đã gửi mẫu", shortLabel: "Đã gửi" },
  { key: "RECEIVED", label: "Lab đã nhận mẫu", shortLabel: "Đã nhận" },
  { key: "PROCESSING", label: "Đang xử lý / Tách chiết", shortLabel: "Xử lý" },
  { key: "ANALYZING", label: "Đang chạy phân tích", shortLabel: "Phân tích" },
  { key: "COMPLETED", label: "Đã có kết quả", shortLabel: "Hoàn thành" },
];

export const STATUS_META: Record<
  CaseStatus,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  SUBMITTED: {
    label: "Chờ Lab nhận mẫu",
    badgeClass: "bg-amber-50 text-amber-700 border border-amber-200",
    stepIndex: 0,
  },
  RECEIVED: {
    label: "Lab đã nhận mẫu",
    badgeClass: "bg-sky-50 text-sky-700 border border-sky-200",
    stepIndex: 1,
  },
  PROCESSING: {
    label: "Đang xử lý mẫu",
    badgeClass: "bg-blue-50 text-blue-700 border border-blue-200",
    stepIndex: 2,
  },
  ANALYZING: {
    label: "Đang phân tích",
    badgeClass: "bg-indigo-50 text-indigo-700 border border-indigo-200",
    stepIndex: 3,
  },
  COMPLETED: {
    label: "Đã có kết quả",
    badgeClass: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    stepIndex: 4,
  },
  REJECTED: {
    label: "Mẫu lỗi / Từ chối",
    badgeClass: "bg-rose-50 text-rose-700 border border-rose-200",
    stepIndex: -1,
  },
};

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount || 0);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
