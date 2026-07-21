import { prisma } from '@/lib/prisma';
import { ok, err } from '@/lib/api-response';

export async function GET() {
  try {
    // Hot topics (most viewed + most active)
    const hotTopics = await prisma.topic.findMany({
      orderBy: { viewCount: 'desc' },
      take: 10,
      include: {
        author: { select: { id: true, username: true, avatar: true, reputation: true } },
        _count: { select: { comments: true, votes: true } },
      },
    });

    // Most discussed (most comments)
    const trendingTopics = await prisma.topic.findMany({
      orderBy: { createdAt: 'desc' },
      take: 6,
      include: {
        author: { select: { id: true, username: true, avatar: true, reputation: true } },
        _count: { select: { comments: true, votes: true } },
      },
    });

    // Opinion leaders (users with most endorsements)
    const leaders = await prisma.user.findMany({
      orderBy: { reputation: 'desc' },
      take: 10,
      select: {
        id: true,
        username: true,
        avatar: true,
        bio: true,
        reputation: true,
        _count: {
          select: {
            topics: true,
            comments: true,
            endorsementsReceived: true,
          },
        },
      },
    });

    // Statistics
    const totalTopics = await prisma.topic.count();
    const totalComments = await prisma.comment.count();
    const totalUsers = await prisma.user.count();

    return ok({
      hotTopics,
      trendingTopics,
      leaders,
      stats: { totalTopics, totalComments, totalUsers },
    });
  } catch (error) {
    console.error('Community error:', error);
    return err('获取社区数据失败', 500);
  }
}
