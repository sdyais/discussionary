import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { value, topicId, commentId } = await request.json();
    if (value !== 1 && value !== -1) return err('投票值无效');
    if (!topicId && !commentId) return err('请指定投票目标');

    // Check for existing vote
    const existing = topicId
      ? await prisma.vote.findUnique({ where: { userId_topicId: { userId: session.userId, topicId } } })
      : commentId
        ? await prisma.vote.findUnique({ where: { userId_commentId: { userId: session.userId, commentId } } })
        : null;

    if (existing) {
      if (existing.value === value) {
        // Remove vote
        await prisma.vote.delete({ where: { id: existing.id } });
        return ok({ action: 'removed', value: 0 });
      }
      // Change vote
      await prisma.vote.update({ where: { id: existing.id }, data: { value } });
      return ok({ action: 'updated', value });
    }

    await prisma.vote.create({
      data: { value, userId: session.userId, topicId: topicId || null, commentId: commentId || null },
    });

    return ok({ action: 'created', value }, 201);
  } catch (error) {
    console.error('Vote error:', error);
    return err('投票失败', 500);
  }
}
