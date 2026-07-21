import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { commentId, targetCommentId } = await request.json();
    if (!commentId) return err('缺少评论参数');

    // Get the source comment to find its author
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: { authorId: true, topicId: true },
    });
    if (!comment) return err('评论不存在');

    // If targeting a specific comment
    if (targetCommentId) {
      const target = await prisma.comment.findUnique({
        where: { id: targetCommentId },
        select: { authorId: true },
      });
      if (!target) return err('目标评论不存在');

      // Check existing
      const existing = await prisma.citation.findFirst({
        where: { giverId: session.userId, commentId, targetCommentId },
      });
      if (existing) {
        await prisma.citation.delete({ where: { id: existing.id } });
        return ok({ action: 'removed' });
      }

      await prisma.citation.create({
        data: {
          giverId: session.userId,
          receiverId: target.authorId,
          commentId,
          targetCommentId,
        },
      });
    } else {
      // Support the comment itself
      const existing = await prisma.citation.findFirst({
        where: { giverId: session.userId, commentId, targetCommentId: null },
      });
      if (existing) {
        await prisma.citation.delete({ where: { id: existing.id } });
        return ok({ action: 'removed' });
      }

      await prisma.citation.create({
        data: {
          giverId: session.userId,
          receiverId: comment.authorId,
          commentId,
        },
      });
    }

    // Increase reputation
    await prisma.user.update({
      where: { id: comment.authorId },
      data: { reputation: { increment: 1 } },
    });

    return ok({ action: 'created' }, 201);
  } catch (error) {
    console.error('Citation error:', error);
    return err('操作失败', 500);
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const commentId = searchParams.get('commentId');
  const topicId = searchParams.get('topicId');

  if (commentId) {
    const citations = await prisma.citation.findMany({
      where: { commentId },
      include: {
        giver: { select: { id: true, username: true } },
        targetComment: {
          select: { id: true, content: true, author: { select: { id: true, username: true } } },
        },
      },
    });
    return ok({ citations, count: citations.length });
  }

  if (topicId) {
    const citations = await prisma.citation.findMany({
      where: { comment: { topicId } },
      include: {
        giver: { select: { id: true, username: true } },
        comment: { select: { id: true, content: true, author: { select: { username: true } } } },
      },
    });
    return ok({ citations, count: citations.length });
  }

  return err('缺少参数', 400);
}
