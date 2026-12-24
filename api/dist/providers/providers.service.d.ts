import { CreateProviderDto } from './dto/create-provider.dto.js';
import { QueryProvidersDto } from './dto/query-providers.dto.js';
import { UpdateProviderDto } from './dto/update-provider.dto.js';
import { Provider } from './entities/provider.entity.js';
export declare class ProviderService {
    private providers;
    private nextId;
    findAll(q: QueryProvidersDto): {
        data: Provider[];
        page: number;
        limit: number;
        total: number;
    };
    findOne(id: number): Provider;
    create(dto: CreateProviderDto): Provider;
    update(id: number, dto: UpdateProviderDto): Provider;
    remove(id: number): void;
    private checkPrices;
}
