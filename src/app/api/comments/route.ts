import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const topicId = searchParams.get('topicId');
  const commentId = searchParams.get('commentId');

  if (commentId) {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: {
        author: { select: { id: true, username: true, avatar: true, reputation: true } },
        _count: { select: { votes: true, citationsGiven: true } },
      },
    });
    return ok({ comment });
  }

  if (!topicId) return err('缺少 topicId 参数');

  const comments = await prisma.comment.findMany({
    where: { topicId, parentId: null },
    orderBy: [{ votes: { _count: 'desc' } }, { createdAt: 'asc' }],
    include: {
      author: { select: { id: true, username: true, avatar: true, reputation: true } },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: { select: { id: true, username: true, avatar: true, reputation: true } },
          _count: { select: { votes: true, citationsGiven: true } },
        },
      },
      _count: { select: { votes: true, citationsGiven: true } },
    },
  });

  return ok({ comments });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { content, topicId, parentId, stance, media } = await request.json();
    if (!content || !topicId) return err('请填写评论内容');
    if (content.length > 5000) return err('评论内容不能超过 5000 个字符');

    const topic = await prisma.topic.findUnique({ where: { id: topicId } });
    if (!topic) return err('议题不存在');

    let depth = 0;
    if (parentId) {
      const parent = await prisma.comment.findUnique({ where: { id: parentId } });
      if (!parent) return err('父评论不存在');
      depth = parent.depth + 1;
      if (depth > 5) return err('回复层级不能超过 5 层');
    }

    const commentData: any = {
      content,
      stance: stance || 'neutral',
      depth,
      authorId: session.userId,
      topicId,
      parentId: parentId || null,
    };

    if (media && Array.isArray(media) && media.length > 0) {
      commentData.media = JSON.stringify(media.slice(0, 3));
    }

    const comment = await prisma.comment.create({
      data: commentData,
      include: {
        author: { select: { id: true, username: true, avatar: true, reputation: true } },
        _count: { select: { votes: true, citationsGiven: true } },
      },
    });

    return ok({ comment }, 201);
  } catch (error) {
    console.error('Create comment error:', error);
    return err('发表评论失败', 500);
  }
}
