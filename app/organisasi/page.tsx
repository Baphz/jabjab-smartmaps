import { ArrowLeftOutlined } from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";
import OrganizationChartViewport from "./OrganizationChartViewport";
import { getAppBranding } from "@/lib/app-branding";
import { buildOrganizationTree, layoutOrganizationBranch } from "@/lib/organization";
import { getPublishedOrganization } from "@/lib/organization-server";
import "./organization.css";

function initials(name: string) {
  const usableWords = name.trim().split(/\s+/).filter((word) => word && !word.includes("."));
  return usableWords.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "–";
}

function OrganizationBranch({
  node,
  origin,
  tier = 0,
}: {
  node: ReturnType<typeof layoutOrganizationBranch>["root"];
  origin: number;
  tier?: number;
}) {
  const column = origin + node.column;
  const row = 2 * tier + 1;
  const lastChild = node.children.at(-1);
  const cardId = `organization-entry-${node.id}`;

  return (
    <li className="organization-branch" role="listitem">
      <div
        id={cardId}
        className={`organization-card organization-card-${node.kind}`}
        data-root={tier === 0 ? "" : undefined}
        style={{ gridColumn: `${column} / span 2`, gridRow: row }}
      >
        {node.kind === "group" ? (
          tier === 0 ? <h2>{node.role}</h2> : <h3>{node.role}</h3>
        ) : (
          <>
            {node.name || node.photoUrl ? (
              <div className="organization-avatar" aria-hidden>
                {initials(node.name)}
                {node.photoUrl ? (
                  <Image src={node.photoUrl} alt="" fill sizes="64px" unoptimized />
                ) : null}
              </div>
            ) : null}
            <div className="organization-role">{node.role}</div>
            {node.name ? <div className="organization-name">{node.name}</div> : null}
            {node.affiliation ? <div className="organization-affiliation">{node.affiliation}</div> : null}
          </>
        )}
      </div>
      {lastChild ? (
        <>
          <div
            className="organization-connector"
            aria-hidden
            style={{
              gridColumn: `${column + node.children[0].column} / ${column + lastChild.column + 2}`,
              gridRow: row + 1,
            }}
          />
          <ul className="organization-children" role="list">
            {node.children.map((child) => (
              <OrganizationBranch key={child.id} node={child} origin={column} tier={tier + 1} />
            ))}
          </ul>
        </>
      ) : null}
    </li>
  );
}

export default async function OrganizationPage() {
  const [organization, branding] = await Promise.all([getPublishedOrganization(), getAppBranding()]);
  const roots = buildOrganizationTree(organization?.nodes ?? []);

  return (
    <main className="organization-page">
      <div className="organization-shell">
        <header className="organization-nav">
          <Link href="/" className="organization-back"><ArrowLeftOutlined aria-hidden /> Kembali ke peta</Link>
          <ThemeModeToggle />
        </header>
        <section className="organization-heading">
          <div>
            <p>{branding.regionLabel}</p>
            <h1>{organization?.title ?? "Struktur Organisasi"}</h1>
          </div>
          {organization?.period ? <span className="organization-period">Periode {organization.period}</span> : null}
        </section>

        {roots.length ? (
          <div className="organization-charts">
            {roots.map((node) => {
              const { root, tiers } = layoutOrganizationBranch(node);
              const left = Math.min(...tiers.map((tier) => tier.left));
              const right = Math.max(...tiers.map((tier) => tier.right));
              return (
                <OrganizationChartViewport key={node.id} labelId={`organization-entry-${node.id}`}>
                  <ul
                    className="organization-tree"
                    role="list"
                    style={{ gridTemplateColumns: `repeat(${right - left + 2}, var(--organization-column))` }}
                  >
                    <OrganizationBranch node={root} origin={1 - left} />
                  </ul>
                </OrganizationChartViewport>
              );
            })}
          </div>
        ) : (
          <p className="organization-empty">Struktur organisasi belum diterbitkan.</p>
        )}
      </div>
    </main>
  );
}
