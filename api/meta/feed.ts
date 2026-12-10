import { buildMetaProductXmlFeed } from '../../lib/metaCatalog.ts';

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  send: (body: string) => void;
  json: (body: unknown) => void;
}

export default async function handler(_req: unknown, res: ServerlessRes) {
  try {
    const xml = await buildMetaProductXmlFeed();
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.status(200).send(xml);
  } catch {
    res.status(502).json({
      ok: false,
      error: 'Unable to build Meta product feed right now.',
    });
  }
}
