import { Global, Module } from '@nestjs/common';
import { RealtimeBridgeService } from './realtime-bridge.service';

@Global()
@Module({
  providers: [RealtimeBridgeService],
  exports: [RealtimeBridgeService],
})
export class RealtimeBridgeModule {}
