export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string | null;
  role: 'CLIENT' | 'ADMIN';
  phone: string | null;
  created_at: string;
}

export interface Service {
  id: number;
  name: string;
  slug: string;
  description: string;
  base_price_cents: number | null;
  is_active: number;
  sort_order: number;
  created_at: string;
}

export type RequestStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'IN_PROGRESS'
  | 'READY_FOR_REVIEW'
  | 'COMPLETED'
  | 'CANCELLED';

export interface WorkRequest {
  id: number;
  client_id: number;
  service_id: number | null;
  title: string;
  description: string;
  deadline: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
}

export interface RequestFileRow {
  id: number;
  request_id: number;
  uploaded_by_id: number;
  uploaded_by_role: 'CLIENT' | 'ADMIN';
  file_path: string;
  file_name: string;
  file_type: string;
  file_size: number;
  version: number;
  created_at: string;
}

export interface MessageRow {
  id: number;
  request_id: number;
  sender_id: number;
  content: string;
  attachment_path: string | null;
  attachment_name: string | null;
  created_at: string;
  read_at: string | null;
  sender_name?: string;
  sender_role?: string;
}

export type InvoiceStatus = 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export interface Invoice {
  id: number;
  number: string;
  request_id: number;
  amount_cents: number;
  currency: string;
  description: string;
  status: InvoiceStatus;
  due_date: string | null;
  gateway: string;
  gateway_order_id: string | null;
  payment_ref: string | null;
  paid_at: string | null;
  created_at: string;
}

export type NotificationType =
  | 'NEW_REQUEST'
  | 'NEW_MESSAGE'
  | 'STATUS_UPDATE'
  | 'INVOICE_ISSUED'
  | 'PAYMENT_RECEIVED'
  | 'FILE_UPLOADED';

export interface AppNotification {
  id: number;
  user_id: number;
  type: NotificationType;
  request_id: number | null;
  message: string;
  is_read: number;
  created_at: string;
}

export interface StatusHistoryRow {
  id: number;
  request_id: number;
  from_status: string | null;
  to_status: string;
  changed_by_id: number | null;
  created_at: string;
  changed_by_name?: string;
}

export interface EmailLogRow {
  id: number;
  to_email: string;
  subject: string;
  body_html: string;
  transport: string;
  sent_at: string;
}
