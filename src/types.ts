export interface User {
  id: number;
  email: string;
  name: string;
  is_premium: boolean;
  google_id?: string;
  created_at?: string;
}

export interface Item {
  id: number;
  name: string;
  price: number;
  category: string;
  url?: string;
  notes?: string;
  wait_period_hours: number;
  created_at: string;
  status: 'waiting' | 'decided_buy' | 'decided_save';
  decided_at?: string;
}

export interface AnalyticsData {
  totalSaved: number;
  totalSpent: number;
  categorySavings: { name: string; value: number }[];
  monthlyTrends: { month: string; saved: number; spent: number }[];
  impulseHours: { hour: string; count: number }[];
  streak: number;
  badges: string[];
}
