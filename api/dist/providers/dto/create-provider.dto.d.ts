import { DELIVERIES, PROVIDER_TYPES } from '../entities/provider.entity.js';
export declare class CreateProviderDto {
    name: string;
    type: (typeof PROVIDER_TYPES)[number];
    province: string;
    languages: string[];
    contact: string;
    priceFrom: number;
    priceTo: number;
    delivery: (typeof DELIVERIES)[number];
    verified?: boolean;
}
