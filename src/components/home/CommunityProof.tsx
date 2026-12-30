import { getDiscordCommunity, DISCORD_INVITE_URL } from '@/lib/discord';
import { CommunityProofView } from './CommunityProofView';

/** Most avatars shown in the stack. */
const MAX_AVATARS = 12;

/**
 * Social-proof beat: a stacked row of real exit1.dev Discord members with
 * a join CTA. Data is fetched server-side and
 * revalidated hourly; the view degrades gracefully when the roster
 * isn't available.
 */
export async function CommunityProof() {
  const community = await getDiscordCommunity();

  return (
    <CommunityProofView
      inviteUrl={DISCORD_INVITE_URL}
      avatars={community?.members.slice(0, MAX_AVATARS) ?? []}
    />
  );
}
