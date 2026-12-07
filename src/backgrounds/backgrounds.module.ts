import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { AppBackground } from './background.entity.js';
import {
  AdminBackgroundsController,
  BackgroundsController,
} from './backgrounds.controller.js';
import { BackgroundsService } from './backgrounds.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([AppBackground]), AuthModule],
  controllers: [BackgroundsController, AdminBackgroundsController],
  providers: [BackgroundsService],
})
export class BackgroundsModule {}
