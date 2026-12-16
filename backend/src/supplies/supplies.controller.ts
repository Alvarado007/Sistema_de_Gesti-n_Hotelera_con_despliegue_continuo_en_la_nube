import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { RecordConsumptionDto } from './dto/record-consumption.dto';
import { UpdateSupplyDto } from './dto/update-supply.dto';
import { UpsertSupplyDto } from './dto/upsert-supply.dto';
import { SuppliesService } from './supplies.service';

@Controller('supplies')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.RECEPCIONISTA, Role.ADMINISTRADOR)
export class SuppliesController {
  constructor(private readonly suppliesService: SuppliesService) {}

  @Get('alerts')
  getLowStockAlerts() {
    return this.suppliesService.getLowStockAlerts();
  }

  @Get('rooms/:roomId')
  getRoomSupplies(@Param('roomId', new ParseUUIDPipe()) roomId: string) {
    return this.suppliesService.getRoomSupplies(roomId);
  }

  @Post('rooms/:roomId')
  upsertRoomSupply(
    @Param('roomId', new ParseUUIDPipe()) roomId: string,
    @Body() dto: UpsertSupplyDto,
  ) {
    return this.suppliesService.upsertRoomSupply(roomId, dto);
  }

  @Patch(':supplyId')
  updateSupply(
    @Param('supplyId', new ParseUUIDPipe()) supplyId: string,
    @Body() dto: UpdateSupplyDto,
  ) {
    return this.suppliesService.updateSupply(supplyId, dto);
  }

  @Post('consumptions')
  recordConsumption(@Body() dto: RecordConsumptionDto) {
    return this.suppliesService.recordConsumption(dto);
  }
}
