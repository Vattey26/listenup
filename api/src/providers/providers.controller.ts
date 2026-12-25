import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Public, Roles } from '../auth/decorators.js';
import { CreateProviderDto } from './dto/create-provider.dto.js';
import { QueryProvidersDto } from './dto/query-providers.dto.js';
import { UpdateProviderDto } from './dto/update-provider.dto.js';
import { ProviderService } from './providers.service.js';

@Controller('providers')
export class ProvidersController {
  constructor(private readonly providers: ProviderService) {}

  @Public()
  @Get()
  findAll(@Query() query: QueryProvidersDto) {
    return this.providers.findAll(query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.providers.findOne(id);
  }

  @Roles('ADMIN')
  @Post()
  create(@Body() dto: CreateProviderDto) {
    return this.providers.create(dto);
  }

  @Roles('ADMIN')
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProviderDto,
  ) {
    return this.providers.update(id, dto);
  }

  @Roles('ADMIN')
  @Delete(':id')
  @HttpCode(204)
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.providers.remove(id);
  }
}
