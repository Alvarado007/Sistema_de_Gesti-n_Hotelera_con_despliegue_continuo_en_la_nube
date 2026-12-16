import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import type { CatalogRoomTypeItem } from './catalog.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get()
  getCatalog(@Query() query: CatalogQueryDto): Promise<CatalogRoomTypeItem[]> {
    return this.catalogService.getCatalog(query);
  }

  @Get(':slugOrId')
  getRoomTypeDetail(
    @Param('slugOrId') slugOrId: string,
  ): Promise<CatalogRoomTypeItem> {
    return this.catalogService.getRoomTypeDetail(slugOrId);
  }
}
