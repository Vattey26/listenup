var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { BadRequestException, Injectable, NotFoundException, } from '@nestjs/common';
let ProviderService = class ProviderService {
    providers = [
        {
            id: 1,
            name: 'Sample Community Clinic',
            type: 'CLINIC',
            province: 'Phnom Penh',
            languages: ['Khmer', 'English'],
            contact: 'Sample contact',
            priceFrom: 0,
            priceTo: 0,
            delivery: 'IN_PERSON',
            verified: true,
        },
        {
            id: 2,
            name: 'Sample Therapist A',
            type: 'THERAPIST',
            province: 'Phnom Penh',
            languages: ['English'],
            contact: 'Sample contact',
            priceFrom: 15,
            priceTo: 30,
            delivery: 'ONLINE',
            verified: true,
        },
        {
            id: 3,
            name: 'Sample Unverified Provider',
            type: 'CLINIC',
            province: 'Kampot',
            languages: ['Khmer'],
            contact: 'Sample contact',
            priceFrom: 20,
            priceTo: 40,
            delivery: 'IN_PERSON',
            verified: false,
        },
    ];
    nextId = 4;
    findAll(q) {
        const search = q.search?.toLowerCase();
        const language = q.language?.toLowerCase();
        const matches = this.providers.filter((p) => p.verified &&
            (!search || p.name.toLowerCase().includes(search)) &&
            (!q.province ||
                p.province.toLowerCase() === q.province.toLowerCase()) &&
            (!language || p.languages.some((l) => l.toLowerCase() === language)) &&
            (!q.free || p.priceTo === 0) &&
            (!q.delivery || p.delivery === q.delivery || p.delivery === 'BOTH'));
        const start = (q.page - 1) * q.limit;
        return {
            data: matches.slice(start, start + q.limit),
            page: q.page,
            limit: q.limit,
            total: matches.length,
        };
    }
    findOne(id) {
        const found = this.providers.find((p) => p.id === id && p.verified);
        if (!found)
            throw new NotFoundException(`Provider ${id} not found`);
        return found;
    }
    create(dto) {
        this.checkPrices(dto.priceFrom, dto.priceTo);
        const provider = {
            id: this.nextId++,
            ...dto,
            verified: dto.verified ?? false,
        };
        this.providers.push(provider);
        return provider;
    }
    update(id, dto) {
        const provider = this.providers.find((p) => p.id === id);
        if (!provider)
            throw new NotFoundException(`Provider ${id} not found`);
        this.checkPrices(dto.priceFrom ?? provider.priceFrom, dto.priceTo ?? provider.priceTo);
        Object.assign(provider, dto);
        return provider;
    }
    remove(id) {
        const index = this.providers.findIndex((p) => p.id === id);
        if (index === -1)
            throw new NotFoundException(`Provider ${id} not found`);
        this.providers.splice(index, 1);
    }
    checkPrices(from, to) {
        if (to < from)
            throw new BadRequestException([
                'priceTo must be greater than or equal to priceFrom',
            ]);
    }
};
ProviderService = __decorate([
    Injectable()
], ProviderService);
export { ProviderService };
//# sourceMappingURL=providers.service.js.map