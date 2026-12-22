// Only the default workspace created during GitHub setup uses this suffix.
export function workspaceLabel(name: string) {
  return /^my workspace [0-9a-f]{8}$/i.test(name) ? 'My Workspace' : name;
}

export function isGeneratedWorkspaceSlug(slug: string) {
  return /^my-workspace-[0-9a-f]{8}(?:-\d+)?$/.test(slug);
}
