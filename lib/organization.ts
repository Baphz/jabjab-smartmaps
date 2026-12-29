export type OrganizationNode = {
  id: string;
  parentId: string | null;
  kind: "group" | "person";
  role: string;
  name: string;
  affiliation: string;
  photoUrl: string;
};

export type OrganizationChart = {
  title: string;
  period: string;
  nodes: OrganizationNode[];
};

export type OrganizationTreeNode = OrganizationNode & { children: OrganizationTreeNode[] };

export function buildOrganizationTree(nodes: OrganizationNode[]): OrganizationTreeNode[] {
  const entries = new Map(nodes.map((node) => [
    node.id,
    { ...node, children: [] } as OrganizationTreeNode,
  ]));
  const roots: OrganizationTreeNode[] = [];

  for (const entry of entries.values()) {
    if (entry.parentId === null) {
      roots.push(entry);
    } else {
      entries.get(entry.parentId)?.children.push(entry);
    }
  }

  return roots;
}

export function getOrganizationDescendants(nodes: OrganizationNode[], id: string) {
  const children = new Map<string, string[]>();
  for (const node of nodes) {
    if (node.parentId) {
      const siblings = children.get(node.parentId) ?? [];
      siblings.push(node.id);
      children.set(node.parentId, siblings);
    }
  }

  const descendants = new Set([id]);
  const remaining = [id];
  for (let index = 0; index < remaining.length; index++) {
    for (const child of children.get(remaining[index]) ?? []) {
      if (!descendants.has(child)) {
        remaining.push(child);
        descendants.add(child);
      }
    }
  }

  return descendants;
}
