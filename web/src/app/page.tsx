import { Arena } from '@/arena/Arena';
import { providers } from '@/server/auth';
import { coachIsOn } from '@/server/coach';
export default function Home() {
  return <Arena coach={coachIsOn()} accounts={providers().length > 0} />;
}
