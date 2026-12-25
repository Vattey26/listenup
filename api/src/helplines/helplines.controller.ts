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
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public, Roles } from '../auth/decorators.js';
import { CreateHelplineDto } from './dto/create-helpline.dto.js';
import { UpdateHelplineDto } from './dto/update-helpline.dto.js';
import { HelplinesService } from './helplines.service.js';

@Controller('helplines')
@ApiTags('helplines')
export class HelplinesController {
  constructor(private readonly helplines: HelplinesService) {}

  @Public()
  @Get()
  findAll() {
    return this.helplines.findAll();
  }

  @Roles('ADMIN')
  @Get('manage')
  @ApiBearerAuth()
  findAllForAdmin() {
    return this.helplines.findAllForAdmin();
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.helplines.findOne(id);
  }

  @Roles('ADMIN')
  @Post()
  @ApiBearerAuth()
  create(@Body() dto: CreateHelplineDto) {
    return this.helplines.create(dto);
  }

  @Roles('ADMIN')
  @Patch(':id')
  @ApiBearerAuth()
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHelplineDto,
  ) {
    return this.helplines.update(id, dto);
  }

  @Roles('ADMIN')
  @Delete(':id')
  @HttpCode(204)
  @ApiBearerAuth()
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.helplines.remove(id);
  }
}
