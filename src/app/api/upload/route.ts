import { ok, err } from '@/lib/api-response';
import { getSession } from '@/lib/auth';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return err('请先登录', 401);

  try {
    const { file } = await request.json();
    if (!file) return err('请选择文件');

    // Validate file size (max 2MB for base64)
    const sizeInBytes = (file.length * 3) / 4;
    if (sizeInBytes > 2 * 1024 * 1024) return err('文件不能超过 2MB');

    // Determine type
    let type = 'image';
    if (file.startsWith('data:video/')) type = 'video';

    return ok({ url: file, type });
  } catch {
    return err('上传失败', 500);
  }
}
