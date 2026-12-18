import { defineRailway, project, service } from 'railway/iac';
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = 'tracepath-api';
export default defineRailway(() => {
  const tracepathApi = service('tracepath-api', {
    build: { buildEnvironment: 'V3', builder: 'DOCKERFILE', dockerfilePath: 'Dockerfile' },
    healthcheck: '/api/v1/health',
    healthcheckTimeout: 120,
    replicas: { iad: 1 },
  });

  return project('tracepath', {
    variables: { managed: false },
    resources: [tracepathApi],
  });
});
