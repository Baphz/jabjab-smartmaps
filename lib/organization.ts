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

type PositionedOrganizationNode = OrganizationNode & {
  column: number;
  children: PositionedOrganizationNode[];
};

type TierBounds = { left: number; right: number };

// Columns count half-card widths. Pack branches by tier and center each
// parent over its outermost children.
export function layoutOrganizationBranch(node: OrganizationTreeNode): {
  root: PositionedOrganizationNode;
  tiers: TierBounds[];
} {
  const branches = node.children.map(layoutOrganizationBranch);
  const childBounds: TierBounds[] = [];
  const children = branches.map(({ root, tiers: childTiers }, index) => {
    let column = 0;
    for (const [tier, { left }] of childTiers.entries()) {
      const previous = childBounds[tier];
      if (previous) column = Math.max(column, previous.right - left + 2);
    }
    // An even span keeps the parent on a whole grid line.
    if (index === branches.length - 1 && column % 2) column++;

    for (const [tier, bounds] of childTiers.entries()) {
      childBounds[tier] = {
        left: childBounds[tier]?.left ?? bounds.left + column,
        right: bounds.right + column,
      };
    }
    return { ...root, column };
  });

  const middle = (children.at(-1)?.column ?? 0) / 2;
  return {
    root: {
      ...node,
      column: 0,
      children: children.map((child) => ({ ...child, column: child.column - middle })),
    },
    tiers: [
      { left: 0, right: 0 },
      ...childBounds.map(({ left, right }) => ({ left: left - middle, right: right - middle })),
    ],
  };
}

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
