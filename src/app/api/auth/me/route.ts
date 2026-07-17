import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { ok, err } from '@/lib/api-response';

export async function GET() {
  const session = await getSession();
  if (!session) return err('未登录', 401);

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, username: true, email: true, bio: true, avatar: true, reputation: true, createdAt: true },
  });
  if (!user) return err('用户不存在', 404);

  return ok({ user });
}
