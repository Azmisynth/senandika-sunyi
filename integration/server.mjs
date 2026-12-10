import { createServer } from 'node:http';
import { createLearningService } from './learning.mjs';
import { createVisitService } from './visit.mjs';

const getVisit = createVisitService();
const getLearningSkills = createLearningService();
const port = Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? '127.0.0.1';

createServer(async (request, response) => {
  const path = request.url?.split('?')[0];
  const slug = path?.match(/^\/api\/visits\/([a-z0-9-]{3,80})$/)?.[1];
  const learning = path === '/api/learning-skills';
  let status = 404;
  let body = { error: 'Not found' };

  if ((slug || learning) && request.method !== 'GET') {
    status = 405;
    body = { error: 'Method not allowed' };
    response.setHeader('Allow', 'GET');
  } else if (learning) {
    status = 200;
    body = await getLearningSkills();
  } else if (slug) {
    const visit = await getVisit(slug);
    if (visit) {
      status = 200;
      body = visit;
    }
  }

  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}).listen(port, host, () => console.log(`Visit service listening on ${host}:${port}`));
