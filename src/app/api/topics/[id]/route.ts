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

  return ok({ topic: { ...topic, viewCount: topic.viewCount + 1 } });
}
