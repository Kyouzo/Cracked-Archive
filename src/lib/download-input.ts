import type { DownloadInput } from "@/shared/schemas";
import type { DownloadWithCategory } from "@/types/models";

/** Turns a stored row back into API input for PATCH-style operations. */
export function downloadToInput(download: DownloadWithCategory): DownloadInput {
  return {
    title: download.title,
    slug: download.slug,
    description: download.description,
    category_id: download.category_id,
    game_name: download.game_name,
    platform: download.platform,
    version: download.version,
    file_name: download.file_name,
    file_key: download.file_key,
    file_size: download.file_size,
    thumbnail_key: download.thumbnail_key,
    screenshots: download.screenshots,
    changelog: download.changelog,
    installation_instructions: download.installation_instructions,
    requirements: download.requirements,
    source_url: download.source_url ?? "",
    status: download.status,
  };
}
