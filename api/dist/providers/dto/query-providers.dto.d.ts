import { DELIVERIES } from '../entities/provider.entity.js';
export declare class QueryProvidersDto {
    search?: string;
    province?: string;
    language?: string;
    free?: boolean;
    delivery?: (typeof DELIVERIES)[number];
    page: number;
    limit: number;
}
