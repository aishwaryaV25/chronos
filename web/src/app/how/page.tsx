import type { Metadata } from 'next';
import Link from 'next/link';
import { Page } from '@/site/Page';
export const metadata: Metadata = { title: 'How it works' };
export default function How() {
  return (
    <Page title="How it works" lead="A small stock exchange runs inside your browser. Here is why you can trust what it says.">
      <div className="prose">
        <h2>The same match always gives the same result</h2>
        <p>The prices and the ordinary traders are drawn from the market number before anyone trades. The engine is C++ and
          uses whole numbers only. A shared link stores the market, the bot and a fingerprint of every trade, so your browser
          can check the replay.</p>
        <h2>Every point is explained</h2>
        <p>Points come from two places: how good each trade’s price was, and how the price moved while you held shares. These
          always add up exactly to your result.</p>
        <h2>Causes are tested, not guessed</h2>
        <p>Adding up trades shows where points went, not why. So we play the match again without your orders in one short
          stretch, or without one rival, and compare. Everything else stays the same, so the difference is the effect.</p>
        <h2>A thousand events, cut down to a few</h2>
        <p>To find the smallest market that beats you, we take events out, in ever smaller groups, for as long as your bot still
          loses. Programmers call this delta debugging, and use it to find the one line that breaks a program. At the end,
          every event that is left is needed.</p>
        <h2>Traps must be fair</h2>
        <p>Anyone can build a small market that beats the leader of the league. The server plays every <Link href="/traps">trap</Link> itself,
          and accepts it only if another bot makes money in it. Every event must be one that a normal market could produce.</p>
        <h2>Missions cannot be passed by luck</h2>
        <p>We played all 2,520 bots the settings can make to choose the goals of the <Link href="/learn">missions</Link>. The bot you
          start with always fails, and only a few of the others pass. If you have an account, the server plays every
          market again before it counts a mission.</p>
        <h2>Advice is tested for luck</h2>
        <p>Each change is tried in 200 other markets. We test up to nine changes at once, so a change can need 119 wins
          before we say it holds up. With an easier test, luck alone would often look like good advice.</p>
        <h2>Scores cannot be faked</h2>
        <p>Your browser never sends a score. It sends your bot, and the server plays the match again with the same engine
          file. That is only possible because the same match always gives the same result.</p>
        <h2>The league cannot be tuned for, or rigged</h2>
        <p>Every day the server draws 100 secret markets for the <Link href="/league">league</Link>. It shows a sealed code
          for them at once, and opens the seal the next day. Anyone can then check that the markets were not changed, and
          replay the winner in their own browser.</p>
        <h2>Bots written in code are locked in</h2>
        <p>They run in a small JavaScript engine of their own, with no page, no network, no clock and no random numbers.
          Work is counted instead of timed, so a slow computer gives the same result as a fast one.</p>
        <h2>Confirmed orders survive a power cut</h2>
        <p>The exchange writes each order to disk before it confirms it. We cut the power 10,000 times in a simulator and
          no confirmed order was lost. You can <Link href="/crash">pull the plug yourself</Link>.</p>
        <h2>What this is not</h2>
        <p>The market is simplified. Winning here does not mean a bot would make real money.</p>
        <h2>What we store</h2>
        <p>You can use everything except classes and saved bots without an account. <Link href="/privacy">This page</Link> lists
          what we store about you, who can see it, and how to delete it.</p>
      </div>
    </Page>
  );
}
