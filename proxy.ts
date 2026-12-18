import { forwardApiRequest } from './proxy-handler.mjs';

export default function proxy(request: Request) {
  return forwardApiRequest(request, process.env.RAILWAY_API_ORIGIN);
}
