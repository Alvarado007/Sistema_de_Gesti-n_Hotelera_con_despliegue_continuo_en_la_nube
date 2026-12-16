import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import type { Response } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ChangeRoomDto } from './dto/change-room.dto';
import { ReceptionService } from './reception.service';

@Controller('reception')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReceptionController {
  constructor(private readonly receptionService: ReceptionService) {}

  @Post('reservations/:id/check-in')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.RECEPCIONISTA, Role.ADMINISTRADOR)
  checkIn(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.receptionService.checkIn(id);
  }

  @Post('reservations/:id/check-out')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.RECEPCIONISTA, Role.ADMINISTRADOR)
  checkOut(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.receptionService.checkOut(id);
  }

  @Post('reservations/:id/change-room')
  @HttpCode(HttpStatus.OK)
  @Roles(Role.RECEPCIONISTA, Role.ADMINISTRADOR)
  changeRoom(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ChangeRoomDto,
  ) {
    return this.receptionService.changeRoom(id, dto);
  }

  @Get('reservations/:id/invoice-pdf')
  @Roles(Role.RECEPCIONISTA, Role.ADMINISTRADOR, Role.HUESPED)
  async downloadInvoicePdf(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Res() res: Response,
  ): Promise<void> {
    const { filename, buffer } = await this.receptionService.generateInvoicePdf(
      id,
      user,
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${filename}"`,
      'Content-Length': buffer.length.toString(),
    });
    res.send(buffer);
  }
}
