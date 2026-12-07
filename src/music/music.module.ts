import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module.js';
import { MusicTrack } from './music-track.entity.js';
import { AdminMusicController, MusicController } from './music.controller.js';
import { MusicService } from './music.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([MusicTrack]), AuthModule],
  controllers: [MusicController, AdminMusicController],
  providers: [MusicService],
})
export class MusicModule {}
