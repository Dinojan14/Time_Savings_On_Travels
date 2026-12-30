export type LanguageCode = 'en' | 'ta' | 'si';

export type Place = {
  id: string;
  districtId: string;
  name_en: string;
  name_ta: string;
  name_si: string;
  lat: number;
  lng: number;
  isMainStand?: boolean;
};

export type District = {
  id: string;
  name_en: string;
  name_ta: string;
  name_si: string;
  hasFullData: boolean;
  places: Place[];
};

export type Route = {
  id: string;
  from: string;
  to: string;
  via: string;
  via_ta?: string;
  via_si?: string;
  waypoints: [number, number][];
  stopIds: string[];
  label_en: string;
  label_ta?: string;
  label_si?: string;
  distanceKm?: number;
  durationMinutes?: number;
};

export type StopTime = {
  placeId: string;
  time: string;
  isEstimated?: boolean;
};

export type BusStatus = 'approved' | 'pending' | 'rejected';

export type TripLiveStatus = 'scheduled' | 'departed' | 'cancelled';

export type BusFleetItem = {
  id: string;
  busName: string;
  busNumber: string;
  ownerName: string;
  operator: 'private' | 'sltb';
  isAC: boolean;
  routePermitNo?: string;
  permitValidUntil?: string;
  stationDistrictId: string;
  routeId?: string;
  createdAt?: string;
};

export type Bus = {
  id: string;
  operator: 'private' | 'sltb';
  isAC: boolean;
  departure: string;
  toleranceMinutes: number;
  routeId: string;
  stopTimes?: StopTime[];
  note?: string;
  specialDayNote?: boolean;
  serviceLabel?: string;
  busName?: string;
  busNumber?: string;
  ownerName?: string;
  routePermitNo?: string;
  permitValidUntil?: string;
  assignedBusId?: string;
  actualDeparture?: string;
  returnDeparture?: string;
  depot?: string;
  submittedBy?: string;
  submittedByName?: string;
  status?: BusStatus;
  liveStatus?: TripLiveStatus;
  liveUpdatedAt?: string;
  liveUpdatedBy?: string;
  liveReason?: string;
  createdAt?: string;
};

export type BusStationContact = {
  id: string;
  districtId: string;
  district_en: string;
  district_ta: string;
  district_si: string;
  name_en: string;
  name_ta: string;
  name_si: string;
  operator: 'sltb' | 'private' | 'authority' | 'hotline';
  phone: string;
  altPhone?: string;
  address?: string;
  source?: string;
};

export type VehicleType = 'car' | 'van' | 'bus';

export type Vehicle = {
  id: string;
  ownerId: string;
  ownerEmail: string;
  ownerName: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  seats: number;
  isAC: boolean;
  contact: string;
  address?: string;
  districtId: string;
  placeId: string;
  price: number;
  priceUnit?: 'day' | 'km';
  extraDetails?: string;
  photos: string[];
  updatedAt?: string;
};

export type TouristPlace = {
  id: string;
  districtId: string;
  name_en: string;
  name_ta: string;
  name_si: string;
  shortDesc_en?: string;
  shortDesc_ta?: string;
  shortDesc_si?: string;
  description_en: string;
  description_ta?: string;
  description_si?: string;
  photos: string[];
  model3d?: string;
  lat: number;
  lng: number;
  bestTime_en?: string;
  bestTime_ta?: string;
  bestTime_si?: string;
  howToReach_en?: string;
  howToReach_ta?: string;
  howToReach_si?: string;
  nearestBusPlaceId?: string;
  category?: string;
  submittedBy?: string;
};

export type UserRole = 'passenger' | 'owner' | 'timekeeper' | 'admin';

export type TimekeeperVerification = 'pending' | 'approved' | 'rejected';

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  districtId?: string;
  stationName?: string;
  operatorType?: 'private' | 'sltb' | 'both';
  licenseRef?: string;
  verificationStatus?: TimekeeperVerification;
};

export type FeedbackItem = {
  id: string;
  rating: number;
  category: 'bus' | 'vehicle' | 'tourist' | 'other';
  comment: string;
  createdAt: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
};
