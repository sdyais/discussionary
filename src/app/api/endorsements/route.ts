import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { endorsedId, topicId } = await request.json();
    if (!endorsedId || !topicId) return err('缺少必要参数');
    if (endorsedId === session.userId) return err('不能推荐自己');

    // Check topic exists
    const topic = await prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) return err('议题不存在');

    // Check if already endorsed
    const existing = await prisma.endorsement.findUnique({
      where: { endorserId_endorsedId_topicId: { endorserId: session.userId, endorsedId, topicId } },
    });

    if (existing) {
      // Remove endorsement
      await prisma.endorsement.delete({ where: { id: existing.id } });
      // Decrease reputation
      await prisma.user.update({
        where: { id: endorsedId },
        data: { reputation: { decrement: 1 } },
      });
      return ok({ action: 'removed' });
    }

    // Create endorsement
    await prisma.endorsement.create({
      data: { endorserId: session.userId, endorsedId, topicId },
    });
    // Increase reputation
    await prisma.user.update({
      where: { id: endorsedId },
      data: { reputation: { increment: 1 } },
    });

    return ok({ action: 'created' }, 201);
  } catch (error) {
    console.error('Endorsement error:', error);
    return err('操作失败', 500);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const topicId = searchParams.get('topicId');
  if (!topicId) return err('缺少 topicId 参数');

  const endorsements = await prisma.endorsement.findMany({
    where: { topicId },
    include: {
      endorser: { select: { id: true, username: true } },
      endorsed: { select: { id: true, username: true, avatar: true, reputation: true } },
    },
  });

  // Aggregate by endorsed user to get counts
  const leaders: Record<string, { user: any; count: number; supporters: string[] }> = {};
  endorsements.forEach((e) => {
    if (!leaders[e.endorsed.id]) {
      leaders[e.endorsed.id] = { user: e.endorsed, count: 0, supporters: [] };
    }
    leaders[e.endorsed.id].count++;
    leaders[e.endorsed.id].supporters.push(e.endorser.username);
  });

  return ok({
    leaders: Object.values(leaders).sort((a: any, b: any) => b.count - a.count),
    totalEndorsements: endorsements.length,
  });
}
