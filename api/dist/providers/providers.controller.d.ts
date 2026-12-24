import { CreateProviderDto } from './dto/create-provider.dto.js';
import { QueryProvidersDto } from './dto/query-providers.dto.js';
import { UpdateProviderDto } from './dto/update-provider.dto.js';
import { ProviderService } from './providers.service.js';
export declare class ProvidersController {
    private readonly providers;
    constructor(providers: ProviderService);
    findAll(query: QueryProvidersDto): {
        data: import("./entities/provider.entity.js").Provider[];
        page: number;
        limit: number;
        total: number;
    };
    findOne(id: number): import("./entities/provider.entity.js").Provider;
    create(dto: CreateProviderDto): import("./entities/provider.entity.js").Provider;
    update(id: number, dto: UpdateProviderDto): import("./entities/provider.entity.js").Provider;
    remove(id: number): void;
}
