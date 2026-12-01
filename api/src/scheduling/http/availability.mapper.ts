import type { AvailabilityBlockView, OpenSlotView } from '@contracts';
import type { BlockWithBooking } from '../repositories/availability.repository';
import type { Block } from '../domain/block';

export function toOpenSlotView(block: Block): OpenSlotView {
  return {
    id: block.id,
    coachId: block.coachId,
    startsAt: block.startsAt.toISOString(),
    endsAt: block.endsAt.toISOString(),
  };
}

export function toAvailabilityBlockView(
  block: BlockWithBooking,
): AvailabilityBlockView {
  return { ...toOpenSlotView(block), booked: block.booked };
}
