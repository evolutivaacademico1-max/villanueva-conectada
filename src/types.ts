export type AppTab = 'barrio' | 'mercado' | 'ayuda' | 'eco';

export type ReportStatus = 'Recibido' | 'En proceso' | 'Resuelto';

export type ReportCategory =
  | 'Bache'
  | 'Fuga de agua'
  | 'Lámpara quemada'
  | 'Basura'
  | 'Semáforo / Señalización';

export type CommentTargetType = 'report' | 'business' | 'pet' | 'solidarity';

export interface CommunityComment {
  id: string;
  targetType: CommentTargetType;
  targetId: string;
  authorId: string;
  authorName: string;
  authorZone: string;
  text: string;
  createdAt: string;
  createdAtMs: number;
}

export interface CitizenUser {
  id: string;
  name: string;
  phone: string; // 8 digits Guatemala e.g. "55123401"
  zone: string;
  pinHash: string;
  pinSalt: string;
  allowWhatsApp: boolean;
  points: number;
  lifetimePoints: number;
  redeemedCoupons: RedeemedCoupon[];
  pointHistory: PointTransaction[];
  createdAt: string;
}

export interface CivicReport {
  id: string;
  category: ReportCategory;
  zone: string;
  description: string;
  coords: string;
  status: ReportStatus;
  createdAt: string;
  createdAtMs: number;
  author: string;
  authorId: string;
  authorZone: string;
  authorPhone?: string;
  allowWhatsApp: boolean;
  supports: number;
  supportedByUserIds?: string[];
}

export interface TrafficAlert {
  id: string;
  corridor: string;
  severity: 'Fluido' | 'Moderado' | 'Congestionado';
  summary: string;
  alternateRoute: string;
  updatedAt: string;
  createdAtMs: number;
  authorName?: string;
}

export type TradeCategory =
  | 'Plomería'
  | 'Electricidad'
  | 'Computación'
  | 'Tutorías'
  | 'Gastronomía'
  | 'Mecánica'
  | 'Veterinaria'
  | 'Hogar y Costura';

export interface LocalBusiness {
  id: string;
  name: string;
  owner: string;
  category: TradeCategory;
  zone: string;
  description: string;
  phone: string; // 8 digits or 502+8 digits
  verified: boolean;
  rating: number;
  hours: string;
  authorId?: string;
  allowWhatsApp: boolean;
  createdAtMs: number;
}

export interface PetPost {
  id: string;
  type: 'Perdida' | 'Encontrada' | 'Adopción';
  petName: string;
  species: 'Perro' | 'Gato' | 'Otro';
  zone: string;
  description: string;
  contactPhone: string;
  postedAt: string;
  createdAtMs: number;
  accentColor: string;
  authorId?: string;
  authorName: string;
  authorZone: string;
  allowWhatsApp: boolean;
}

export interface SolidarityItem {
  id: string;
  mode: 'Ofrezco' | 'Solicito';
  title: string;
  category: 'Movilidad' | 'Medicamentos' | 'Insumos' | 'Apoyo Vecinal';
  zone: string;
  description: string;
  contactPhone: string;
  postedAt: string;
  createdAtMs: number;
  claimed?: boolean;
  authorId?: string;
  authorName: string;
  authorZone: string;
  allowWhatsApp: boolean;
}

export interface EcoPoint {
  id: string;
  name: string;
  zone: string;
  address: string;
  schedule: string;
  materials: string[];
  coords: string;
  totalKgCollected: number;
}

export interface RewardCoupon {
  id: string;
  title: string;
  partner: string;
  zone: string;
  cost: number;
  discountLabel: string;
  description: string;
}

export interface RedeemedCoupon {
  id: string;
  couponId: string;
  title: string;
  partner: string;
  code: string;
  redeemedAt: string;
}

export interface PointTransaction {
  id: string;
  label: string;
  amount: number;
  date: string;
}

export interface CommunityStore {
  users: CitizenUser[];
  reports: CivicReport[];
  trafficAlerts: TrafficAlert[];
  businesses: LocalBusiness[];
  pets: PetPost[];
  solidarity: SolidarityItem[];
  ecoPoints: EcoPoint[];
  comments: CommunityComment[];
}

export type DatabaseMode = 'firebase' | 'local';
