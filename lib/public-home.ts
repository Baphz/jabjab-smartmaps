import "server-only";

import { unstable_cache } from "next/cache";
import { buildDefaultActivityRange, getActivitySources } from "@/lib/activity-server";
import { PUBLIC_HOME_TAG } from "@/lib/public-cache";
import { prisma } from "@/lib/prisma";

export const getPublicHomeData = unstable_cache(
  async (year: number) => {
    const [labs, activity, recentArticles] = await Promise.all([
      prisma.lab.findMany({
        select: {
          id: true,
          name: true,
          address: true,
          addressDetail: true,
          provinceName: true,
          cityName: true,
          cityType: true,
          districtName: true,
          villageName: true,
          villageType: true,
          latitude: true,
          longitude: true,
          labPhotoUrl: true,
          head1Name: true,
          head2Name: true,
          head1PhotoUrl: true,
          head2PhotoUrl: true,
          phone: true,
          websiteUrl: true,
          types: { select: { id: true, name: true } },
        },
        orderBy: { name: "asc" },
      }),
      getActivitySources({ onlyPublished: true, ...buildDefaultActivityRange(year) }),
      prisma.article.findMany({
        where: {
          isPublished: true,
        },
        select: {
          id: true,
          slug: true,
          title: true,
          excerpt: true,
          coverImageUrl: true,
          publishedAt: true,
          isGlobal: true,
          lab: {
            select: {
              id: true,
              name: true,
              provinceName: true,
              cityName: true,
              cityType: true,
              districtName: true,
              villageName: true,
              villageType: true,
            },
          },
        },
        orderBy: [{ publishedAt: "desc" }, { title: "asc" }],
        take: 5,
      }),
    ]);

    return {
      labs,
      items: activity.sources,
      recentArticles: recentArticles.map((article) => ({
        ...article,
        publishedAt: article.publishedAt.toISOString(),
      })),
    };
  },
  ["public-home-v1"],
  { tags: [PUBLIC_HOME_TAG], revalidate: 300 }
);
