import { lazy, type ComponentType } from 'react';
import type { ToolRecord } from '../../types';
import type { DevToolSlug } from './types';

const DEV_TOOL_COMPONENTS: Record<
  DevToolSlug,
  ComponentType<{ tool: ToolRecord }>
> = {
  'json-formatter': lazy(() => import('./workspaces/JsonFormatterTool')),
  'json-validator': lazy(() => import('./workspaces/JsonValidatorTool')),
  'base64-encoder': lazy(() => import('./workspaces/Base64Tool')),
  'url-encoder': lazy(() => import('./workspaces/UrlTool')),
  'uuid-generator': lazy(() => import('./workspaces/UuidTool')),
  'hash-generator': lazy(() => import('./workspaces/HashTool')),
  'jwt-inspector': lazy(() => import('./workspaces/JwtTool')),
  'regex-tester': lazy(() => import('./workspaces/RegexTool')),
};

export function isActiveDevTool(slug: string): slug is DevToolSlug {
  return Object.prototype.hasOwnProperty.call(DEV_TOOL_COMPONENTS, slug);
}

export function DevToolWorkspace({ tool }: { tool: ToolRecord }) {
  if (!isActiveDevTool(tool.slug)) {
    return null;
  }
  const WorkspaceComponent = DEV_TOOL_COMPONENTS[tool.slug];
  return <WorkspaceComponent tool={tool} />;
}
