import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { reason, description, topicId, commentId } = await request.json();
    if (!reason) return err('请选择举报原因');
    if (!topicId && !commentId) return err('请指定举报目标');

    const report = await prisma.report.create({
      data: {
        reason,
        description: description || '',
        reporterId: session.userId,
        topicId: topicId || null,
        commentId: commentId || null,
      },
    });

    return ok({ report }, 201);
  } catch (error) {
    console.error('Report error:', error);
    return err('举报失败', 500);
  }
}
