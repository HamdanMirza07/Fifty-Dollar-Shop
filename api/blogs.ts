import { getServerBlogs } from '../lib/storeState.ts';

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (body: unknown) => void;
}

export default async function handler(_req: unknown, res: ServerlessRes) {
  const blogs = getServerBlogs();
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
  res.status(200).json({ ok: true, blogs });
}
