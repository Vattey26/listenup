export const PROVIDER_TYPES = ['THERAPIST', 'CLINIC', 'NGO'] as const;
export const DELIVERIES = ['ONLINE', 'IN_PERSON', 'BOTH'] as const;

export class Provider {
  id!: number;
  name!: string;
  type!: (typeof PROVIDER_TYPES)[number];
  province!: string;
  languages!: string[];
  contact!: string;
  priceFrom!: number;
  priceTo!: number;
  delivery!: (typeof DELIVERIES)[number];
  verified!: boolean;
}
