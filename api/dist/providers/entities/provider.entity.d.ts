export declare const PROVIDER_TYPES: readonly ["THERAPIST", "CLINIC", "NGO"];
export declare const DELIVERIES: readonly ["ONLINE", "IN_PERSON", "BOTH"];
export declare class Provider {
    id: number;
    name: string;
    type: (typeof PROVIDER_TYPES)[number];
    province: string;
    languages: string[];
    contact: string;
    priceFrom: number;
    priceTo: number;
    delivery: (typeof DELIVERIES)[number];
    verified: boolean;
}
