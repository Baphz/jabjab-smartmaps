import { CalendarOutlined, EnvironmentOutlined } from "@ant-design/icons";
import Image from "next/image";
import type { CSSProperties } from "react";
import { getAppBranding } from "@/lib/app-branding";
import { resolveStoredPhotoUrl } from "@/lib/drive-file";
import { buildOrganizationTree, layoutOrganizationBranch, type OrganizationTreeNode } from "@/lib/organization";
import { canOptimizeOrganizationPhoto } from "@/lib/organization-photo";
import { getPublishedOrganization } from "@/lib/organization-server";
import OrganizationChartViewport from "./OrganizationChartViewport";
import "./organization.css";

type BranchLayout = ReturnType<typeof layoutOrganizationBranch>;
type MemberStacks = ReadonlyMap<string, OrganizationTreeNode[]>;

const cardRowSpan = 4;

function entryId(id: string) {
  return `organization-entry-${id}`;
}

function initials(name: string) {
  const usableWords = name.trim().split(/\s+/).filter((word) => word && !word.includes("."));
  return usableWords.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "–";
}

function OrganizationPortrait({ node, compact = false, eager = false }: {
  node: OrganizationTreeNode;
  compact?: boolean;
  eager?: boolean;
}) {
  if (!node.name && !node.photoUrl) return null;
  const source = resolveStoredPhotoUrl(node.photoUrl);
  const size = compact ? 32 : 64;

  return (
    <div className="organization-avatar" aria-hidden>
      <span>{initials(node.name)}</span>
      {source ? (
        <Image
          src={source}
          alt=""
          width={size}
          height={size}
          unoptimized={!canOptimizeOrganizationPhoto(source)}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          draggable={false}
        />
      ) : null}
    </div>
  );
}

function OrganizationBranch({
  node,
  origin,
  tier = 0,
  hideRoot = false,
  memberStacks,
  firstPortraitId,
}: {
  node: BranchLayout["root"];
  origin: number;
  tier?: number;
  hideRoot?: boolean;
  memberStacks?: MemberStacks;
  firstPortraitId?: string;
}) {
  const column = origin + node.column;
  const row = (cardRowSpan + 1) * tier + 1;
  const lastChild = node.children.at(-1);
  const members = memberStacks?.get(node.id);
  const position = { gridColumn: `${column} / span 2`, gridRow: `${row} / span ${cardRowSpan}` };

  return (
    <li className="organization-branch" role="listitem">
      {members ? (
        <div className="liquid-glass organization-card organization-member-stack" style={position}>
          <h4>Anggota</h4>
          <ul>
            {members.map((member) => (
              <li className="organization-member" id={entryId(member.id)} key={member.id}>
                <OrganizationPortrait node={member} compact />
                <div>
                  <div className="organization-name">{member.name || member.role}</div>
                  {member.affiliation ? <div className="organization-affiliation">{member.affiliation}</div> : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : hideRoot ? null : (
        <div
          id={entryId(node.id)}
          className={`liquid-glass organization-card organization-card-${node.kind}`}
          data-root={tier === 0 ? "" : undefined}
          style={position}
        >
          {node.kind === "group" ? (
            tier === 0 ? <h3>{node.role}</h3> : <h4>{node.role}</h4>
          ) : (
            <>
              <OrganizationPortrait node={node} eager={node.id === firstPortraitId} />
              <div className="organization-role">{node.role}</div>
              {node.name ? <div className="organization-name">{node.name}</div> : null}
              {node.affiliation ? <div className="organization-affiliation">{node.affiliation}</div> : null}
            </>
          )}
        </div>
      )}
      {lastChild ? (
        <>
          <div
            className="organization-connector"
            aria-hidden
            style={{
              gridColumn: `${column + node.children[0].column} / ${column + lastChild.column + 2}`,
              gridRow: row + cardRowSpan,
            }}
          />
          <ul className="organization-children" role="list">
            {node.children.map((child) => (
              <OrganizationBranch key={child.id} node={child} origin={column} tier={tier + 1}
                memberStacks={memberStacks} firstPortraitId={firstPortraitId} />
            ))}
          </ul>
        </>
      ) : null}
    </li>
  );
}

function getRadius({ tiers }: BranchLayout) {
  return Math.max(...tiers.map(({ left, right }) => Math.max(-left, right))) + 1;
}

function OrganizationTree({
  layout,
  hideRoot = false,
  memberStacks,
}: {
  layout: BranchLayout;
  hideRoot?: boolean;
  memberStacks?: MemberStacks;
}) {
  const radius = getRadius(layout);
  const firstPortrait = hideRoot ? undefined : [layout.root, ...layout.root.children]
    .filter((node) => node.kind === "person" && node.photoUrl)
    .sort((a, b) => Math.abs(a.column) - Math.abs(b.column))[0];
  return (
    <ul className="organization-tree" role="list"
      style={{ gridTemplateColumns: `repeat(${2 * radius}, var(--organization-column))` }}>
      <OrganizationBranch node={layout.root} origin={radius} hideRoot={hideRoot}
        memberStacks={memberStacks} firstPortraitId={firstPortrait?.id} />
    </ul>
  );
}

const leadershipStages = [
  { id: "deputies", label: "Wakil Ketua", entries: [["wakil-ketua", "wakil ketua"]] },
  { id: "secretariat", label: "Sekretaris & Bendahara", entries: [["sekretaris", "sekretaris"], ["bendahara", "bendahara"]] },
  { id: "departments", label: "Bidang Kerja", entries: [["bidang", "bidang kerja"]] },
];

function stackDepartmentMembers(node: OrganizationTreeNode, stacks: Map<string, OrganizationTreeNode[]>): OrganizationTreeNode {
  const members = node.children;
  if (members.length && members.every((member) => (
    member.kind === "person" && !member.children.length && member.role.trim().toLowerCase() === "anggota"
  ))) {
    stacks.set(members[0].id, members);
    return { ...node, children: [members[0]] };
  }
  return { ...node, children: members.map((child) => stackDepartmentMembers(child, stacks)) };
}

function getLeadershipStages(root: OrganizationTreeNode) {
  const [chair] = root.children;
  if (root.children.length !== 1 || (chair.role.trim().toLowerCase() !== "ketua" && chair.id !== "ketua")) return null;

  const orderedStages = leadershipStages.map((stage) => ({ ...stage, nodes: [] as OrganizationTreeNode[] }));
  const others: OrganizationTreeNode[] = [];
  for (const node of chair.children) {
    const role = node.role.trim().toLowerCase();
    const stage = orderedStages.find(({ entries }) => entries.some(([id]) => node.id === id))
      ?? orderedStages.find(({ entries }) => entries.some(([, label]) => role === label))
      ?? (role.startsWith("wakil ketua ") ? orderedStages[0] : undefined);
    (stage?.nodes ?? others).push(node);
  }
  if (others.length === chair.children.length) return null;

  const stages = [
    ...orderedStages.slice(0, 2),
    { id: "other", label: "Jajaran lainnya", nodes: others },
    orderedStages[2],
  ].filter(({ nodes }) => nodes.length).map(({ id, label, nodes }) => {
    const memberStacks = new Map<string, OrganizationTreeNode[]>();
    const children = id === "departments" ? nodes.map((node) => stackDepartmentMembers(node, memberStacks)) : nodes;
    return {
      id: `${entryId(root.id)}-stage-${id}`,
      label,
      memberStacks,
      layout: layoutOrganizationBranch({ ...chair, children }),
    };
  });

  return {
    chair,
    head: layoutOrganizationBranch({ ...root, children: [{ ...chair, children: [] }] }),
    stages,
  };
}

function makeChart(node: OrganizationTreeNode) {
  const overviewId = entryId(node.id);
  const leadership = getLeadershipStages(node);
  if (!leadership) {
    return { id: node.id, label: node.role, overviewId, targets: [], content: <OrganizationTree layout={layoutOrganizationBranch(node)} /> };
  }

  const { chair, head, stages } = leadership;
  const railColumns = Math.max(1, ...stages.slice(0, -1).map(({ layout }) => getRadius(layout)));

  return {
    id: node.id,
    label: node.role,
    overviewId,
    targets: [{ id: entryId(chair.id), label: chair.role }, ...stages.map(({ id, label }) => ({ id, label }))],
    content: (
      <div className="organization-leadership" style={{
        "--organization-rail-offset": `calc(var(--organization-column) * ${railColumns} + 1.25rem)`,
      } as CSSProperties}>
        <OrganizationTree layout={head} />
        <ol className="organization-stages" role="list">
          {stages.map(({ id, layout, memberStacks }) => (
            <li className="organization-stage" id={id} key={id}>
              <OrganizationTree layout={layout} hideRoot memberStacks={memberStacks} />
            </li>
          ))}
        </ol>
      </div>
    ),
  };
}

export default async function OrganizationPage() {
  const [organization, branding] = await Promise.all([
    getPublishedOrganization(), getAppBranding(),
  ]);
  const roots = buildOrganizationTree(organization?.nodes ?? []);
  const charts = roots.map(makeChart);
  const initialChart = charts.find((chart) => chart.id === "pengurus" || chart.label.toLowerCase() === "pengurus") ?? charts[0];

  return (
    <main className="organization-page">
      <div className="organization-shell">
        <header className="liquid-glass organization-heading">
          <p className="organization-region"><EnvironmentOutlined aria-hidden /> {branding.regionLabel}</p>
          <h1>{organization?.title ?? "Struktur Organisasi"}</h1>
          {organization?.period ? (
            <p className="liquid-glass organization-period"><CalendarOutlined aria-hidden /> Periode {organization.period}</p>
          ) : null}
        </header>

        {initialChart ? (
          <OrganizationChartViewport charts={charts} initialChartId={initialChart.id} />
        ) : (
          <p className="liquid-glass organization-empty">Struktur organisasi belum diterbitkan.</p>
        )}
      </div>
    </main>
  );
}
