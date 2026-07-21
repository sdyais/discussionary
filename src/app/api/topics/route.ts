import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1');
  const tag = searchParams.get('tag') || '';
  const sort = searchParams.get('sort') || 'latest';
  const limit = 20;
  const skip = (page - 1) * limit;

  const where = tag ? { tags: { contains: tag } } : {};

  const orderBy = sort === 'hot'
    ? { viewCount: 'desc' as const }
    : { createdAt: 'desc' as const };

  const [topics, total] = await Promise.all([
    prisma.topic.findMany({
      where,
      orderBy: [orderBy, { createdAt: 'desc' }],
      skip,
      take: limit,
      include: {
        author: { select: { id: true, username: true, avatar: true, reputation: true } },
        _count: { select: { comments: true, votes: true } },
      },
    }),
    prisma.topic.count({ where }),
  ]);

  return ok({ topics, total, page, totalPages: Math.ceil(total / limit) });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { title, description, tags, stance, media } = await request.json();
    if (!title || !description) return err('请填写议题标题和描述');
    if (title.length > 100) return err('标题长度不能超过 100 个字符');

    const topicData: any = {
      title,
      description,
      tags: tags || '',
      stance: stance || 'neutral',
      authorId: session.userId,
    };

    if (media && Array.isArray(media) && media.length > 0) {
      topicData.media = JSON.stringify(media.slice(0, 5));
    }

    const topic = await prisma.topic.create({
      data: topicData,
      include: {
        author: { select: { id: true, username: true, avatar: true, reputation: true } },
        _count: { select: { comments: true, votes: true } },
      },
    });

    return ok({ topic }, 201);
  } catch (error) {
    console.error('Create topic error:', error);
    return err('发布议题失败', 500);
  }
}
