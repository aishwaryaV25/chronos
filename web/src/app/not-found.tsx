import Link from 'next/link';
import { Page } from '@/site/Page';
export default function NotFound() {
  return <Page title="Nothing here" lead="This link does not lead to a match."><p><Link href="/">Go to the arena</Link></p></Page>;
}
