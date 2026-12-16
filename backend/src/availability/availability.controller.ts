import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AvailabilityService } from './availability.service';
import type { MonthlyCalendarResponse } from './availability.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get('rooms')
  findAvailableRooms(@Query() query: AvailabilityQueryDto) {
    return this.availabilityService.findAvailableRooms(query);
  }

  @Get('calendar')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.RECEPCIONISTA, Role.ADMINISTRADOR)
  getMonthlyCalendar(
    @Query() query: CalendarQueryDto,
  ): Promise<MonthlyCalendarResponse> {
    return this.availabilityService.getMonthlyCalendar(query);
  }
}
