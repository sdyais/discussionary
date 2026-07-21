import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const topic = await prisma.topic.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, username: true, avatar: true, reputation: true } },
      _count: { select: { comments: true, votes: true } },
    },
  });

  if (!topic) return err('议题不存在', 404);

  // Increment view count
  await prisma.topic.update({ where: { id }, data: { viewCount: { increment: 1 } } });

  // Get endorsements for this topic
  const endorsements = await prisma.endorsement.findMany({
    where: { topicId: id },
    include: {
      endorsed: { select: { id: true, username: true, avatar: true, reputation: true } },
    },
  });

  // Aggregate endorsements by user
  const leaderMap: Record<string, any> = {};
  endorsements.forEach((e) => {
    if (!leaderMap[e.endorsed.id]) {
      leaderMap[e.endorsed.id] = {
        user: e.endorsed,
        endorsementCount: 0,
      };
    }
    leaderMap[e.endorsed.id].endorsementCount++;
  });

  return ok({
    topic: {
      ...topic,
      viewCount: topic.viewCount + 1,
      opinionLeaders: Object.values(leaderMap).sort((a: any, b: any) => b.endorsementCount - a.endorsementCount),
      totalEndorsements: endorsements.length,
    },
  });
}
