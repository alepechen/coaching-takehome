import { useCurrentUser } from '../../identity';
import { MyBlocksList } from './MyBlocksList';
import { PublishForm } from './PublishForm';

export function CoachAvailabilityPage() {
  const user = useCurrentUser();
  if (!user) return null;

  return (
    <>
      <h1>My availability</h1>
      <PublishForm timeZone={user.timeZone} />
      <MyBlocksList timeZone={user.timeZone} />
    </>
  );
}
