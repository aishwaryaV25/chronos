import { Arena } from '@/arena/Arena';
import { coachIsOn } from '@/server/coach';
export default function Home() {
  return <Arena coach={coachIsOn()} />;
}
