import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateProviderDto } from './dto/create-provider.dto.js';
import { QueryProvidersDto } from './dto/query-providers.dto.js';
import { UpdateProviderDto } from './dto/update-provider.dto.js';
import { Provider } from './entities/provider.entity.js';

@Injectable()
export class ProviderService {
  private providers: Provider[] = [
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
  private nextId = 4;

  findAll(q: QueryProvidersDto) {
    const search = q.search?.toLowerCase();
    const language = q.language?.toLowerCase();
    const matches = this.providers.filter(
      (p) =>
        p.verified &&
        (!search || p.name.toLowerCase().includes(search)) &&
        (!q.province ||
          p.province.toLowerCase() === q.province.toLowerCase()) &&
        (!language || p.languages.some((l) => l.toLowerCase() === language)) &&
        (!q.free || p.priceTo === 0) &&
        (!q.delivery || p.delivery === q.delivery || p.delivery === 'BOTH'),
    );
    const start = (q.page - 1) * q.limit;
    return {
      data: matches.slice(start, start + q.limit),
      page: q.page,
      limit: q.limit,
      total: matches.length,
    };
  }

  findOne(id: number) {
    const found = this.providers.find((p) => p.id === id && p.verified);
    if (!found) throw new NotFoundException(`Provider ${id} not found`);
    return found;
  }

  create(dto: CreateProviderDto) {
    this.checkPrices(dto.priceFrom, dto.priceTo);
    const provider: Provider = {
      id: this.nextId++,
      ...dto,
      verified: dto.verified ?? false,
    };
    this.providers.push(provider);
    return provider;
  }

  update(id: number, dto: UpdateProviderDto) {
    const provider = this.providers.find((p) => p.id === id);
    if (!provider) throw new NotFoundException(`Provider ${id} not found`);
    this.checkPrices(
      dto.priceFrom ?? provider.priceFrom,
      dto.priceTo ?? provider.priceTo,
    );
    Object.assign(provider, dto);
    return provider;
  }

  remove(id: number) {
    const index = this.providers.findIndex((p) => p.id === id);
    if (index === -1) throw new NotFoundException(`Provider ${id} not found`);
    this.providers.splice(index, 1);
  }

  private checkPrices(from: number, to: number) {
    if (to < from)
      throw new BadRequestException([
        'priceTo must be greater than or equal to priceFrom',
      ]);
  }
}
