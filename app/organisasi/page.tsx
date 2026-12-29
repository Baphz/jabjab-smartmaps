import { ArrowLeftOutlined } from "@ant-design/icons";
import Image from "next/image";
import Link from "next/link";
import ThemeModeToggle from "@/components/theme/ThemeModeToggle";
import { getAppBranding } from "@/lib/app-branding";
import { buildOrganizationTree, type OrganizationTreeNode } from "@/lib/organization";
import { getPublishedOrganization } from "@/lib/organization-server";
import "./organization.css";

function initials(name: string) {
  const usableWords = name.trim().split(/\s+/).filter((word) => word && !word.includes("."));
  return usableWords.slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "–";
}

function OrganizationBranch({
  node,
  isRoot = false,
}: {
  node: OrganizationTreeNode;
  isRoot?: boolean;
}) {
  if (node.kind === "group") {
    return (
      <li className="organization-group">
        {isRoot ? <h2>{node.role}</h2> : <h3>{node.role}</h3>}
        {node.children.length > 0 ? (
          <ul className="organization-children">
            {node.children.map((child) => <OrganizationBranch key={child.id} node={child} />)}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <li className="organization-person">
      <div className="organization-person-card">
        <div className="organization-avatar" aria-hidden>
          {initials(node.name)}
          {node.photoUrl ? (
            <Image src={node.photoUrl} alt="" fill sizes="64px" unoptimized />
          ) : null}
        </div>
        <div className="organization-person-info">
          <div className="organization-role">{node.role}</div>
          {node.name ? <div className="organization-name">{node.name}</div> : null}
          {node.affiliation ? <div className="organization-affiliation">{node.affiliation}</div> : null}
        </div>
      </div>
      {node.children.length > 0 ? (
        <ul className="organization-children">
          {node.children.map((child) => <OrganizationBranch key={child.id} node={child} />)}
        </ul>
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
          <ul className="organization-tree" aria-label="Hierarki organisasi">
            {roots.map((node) => <OrganizationBranch key={node.id} node={node} isRoot />)}
          </ul>
        ) : (
          <p className="organization-empty">Struktur organisasi belum diterbitkan.</p>
        )}
      </div>
    </main>
  );
}
