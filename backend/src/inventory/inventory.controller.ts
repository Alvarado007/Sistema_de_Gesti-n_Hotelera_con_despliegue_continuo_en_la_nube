import {
  Body,
  Controller,
  Delete,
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
import { CreateRoomTypeDto } from './dto/create-room-type.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomStatusDto } from './dto/update-room-status.dto';
import { UpdateRoomTypeDto } from './dto/update-room-type.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { InventoryService } from './inventory.service';

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('room-types')
  @Roles(Role.ADMINISTRADOR, Role.RECEPCIONISTA)
  listRoomTypes() {
    return this.inventoryService.listRoomTypes();
  }

  @Get('room-types/:id')
  @Roles(Role.ADMINISTRADOR, Role.RECEPCIONISTA)
  getRoomType(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventoryService.getRoomType(id);
  }

  @Post('room-types')
  @Roles(Role.ADMINISTRADOR)
  createRoomType(@Body() dto: CreateRoomTypeDto) {
    return this.inventoryService.createRoomType(dto);
  }

  @Patch('room-types/:id')
  @Roles(Role.ADMINISTRADOR)
  updateRoomType(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateRoomTypeDto,
  ) {
    return this.inventoryService.updateRoomType(id, dto);
  }

  @Delete('room-types/:id')
  @Roles(Role.ADMINISTRADOR)
  deleteRoomType(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventoryService.deleteRoomType(id);
  }

  @Get('rooms')
  @Roles(Role.ADMINISTRADOR, Role.RECEPCIONISTA)
  listRooms() {
    return this.inventoryService.listRooms();
  }

  @Get('rooms/:id')
  @Roles(Role.ADMINISTRADOR, Role.RECEPCIONISTA)
  getRoom(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventoryService.getRoom(id);
  }

  @Post('rooms')
  @Roles(Role.ADMINISTRADOR)
  createRoom(@Body() dto: CreateRoomDto) {
    return this.inventoryService.createRoom(dto);
  }

  @Patch('rooms/:id')
  @Roles(Role.ADMINISTRADOR)
  updateRoom(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateRoomDto,
  ) {
    return this.inventoryService.updateRoom(id, dto);
  }

  @Patch('rooms/:id/status')
  @Roles(Role.ADMINISTRADOR, Role.RECEPCIONISTA)
  updateRoomStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateRoomStatusDto,
  ) {
    return this.inventoryService.updateRoomStatus(id, dto);
  }

  @Delete('rooms/:id')
  @Roles(Role.ADMINISTRADOR)
  deleteRoom(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventoryService.deleteRoom(id);
  }
}
