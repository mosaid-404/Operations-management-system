
export interface ShiftDefinition {
  id: string;
  name: string;
  price: number;
  category: 'round' | 'return'; // 'round' for ذهاب وعودة, 'return' for صد رد
}

export interface Driver {
  id: string;
  name: string;
  code: string;
  line: string;
  factory: string;
  shifts: ShiftDefinition[];
}

export interface ShiftRecord {
  driverId: string;
  date: string; // ISO string YYYY-MM-DD
  shiftId: string;
  morning: boolean;
  evening: boolean;
}

export interface Deduction {
  id: string;
  driverId: string;
  monthYear: string; // YYYY-MM
  amount: number;
  reason: string;
}

export interface ExtraWork {
  id: string;
  driverId: string;
  monthYear: string; // YYYY-MM
  amount: number;
  reason: string;
}

export interface NoteItem {
  id: string;
  content: string;
  timestamp: number;
}

export interface Note {
  id: string;
  driverId: string;
  monthYear: string; // YYYY-MM
  items: NoteItem[];
}

export interface AppSettings {
  adminUsername: string;
  adminPassword: string;
  darkMode?: boolean;
  companyName?: string;
  logoUrl?: string;
}
