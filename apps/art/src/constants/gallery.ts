export const GALLERY_PAGE_SIZE = 24;
export const GALLERY_EAGER_PAGES = 2;
export const GALLERY_PREFETCH_MARGIN = '2400px';

export const GALLERY_TILE_ASPECT_FALLBACK = 1;
export const GALLERY_TILE_ASPECT_MIN = 0.5;
export const GALLERY_TILE_ASPECT_MAX = 2.5;
export const GALLERY_LAST_ROW_STRETCH_MIN_FILL = 0.5;
export const GALLERY_FULL_ROW_BASIS_SLACK = 0.999;
export const ASSET_SUMMARY_TAG_LIMIT = 3;
export const ASSET_TITLE_MAX_LENGTH = 120;
export const ASSET_DESCRIPTION_MAX_LENGTH = 2000;
export const GALLERY_MOSAIC_SIZES = '(min-width: 1024px) 50vw, 100vw';
export const GALLERY_MOSAIC_FEATURE_CHANCE = 0.2;
export const GALLERY_MOSAIC_FEATURE_MAX_ASPECT = 1.1;
export const GALLERY_MOSAIC_FEATURE_MIN_ASPECT = 0.9;
export const GALLERY_MOSAIC_LANDSCAPE_MIN_ASPECT = 1.25;
export const GALLERY_MOSAIC_FOCUS_POSITION = '50% 30%';
export const GALLERY_MOSAIC_WIDE_QUERY = '(min-width: 640px)';
export const GALLERY_MOSAIC_COLUMNS_NARROW = 2;
export const GALLERY_MOSAIC_COLUMNS_WIDE = 4;
export const GALLERY_MOSAIC_GAP_NARROW_PX = 8;
export const GALLERY_MOSAIC_GAP_WIDE_PX = 12;
export const GALLERY_MOSAIC_LEVEL_TOLERANCE = 0.2;
export const ARTWORK_FALLBACK_DIMENSION_PX = 1200;
export const WORKSPACE_GALLERY_ROUTE = '/app/gallery';
export const GALLERY_SECTION_PARAM = 'section';
export const GALLERY_TAG_PARAM = 'tag';
export const GALLERY_PROJECTS_SECTION = 'projects';
export const GALLERY_PROJECTS_SECTION_QUERY = `${GALLERY_SECTION_PARAM}=${GALLERY_PROJECTS_SECTION}`;
export const UPLOAD_CONCURRENCY = 4;
export const BYTES_PER_MEGABYTE = 1024 * 1024;
export const ASSET_DELETION_QUERY_PREFIXES = ['/assets', '/projects'] as const;
export const GALLERY_SEARCH_DEBOUNCE_MS = 300;
export const GALLERY_TAG_SUGGESTION_LIMIT = 8;
export const PROCESS_LABEL_MAX_LENGTH = 40;
export const GALLERY_ART_SORTS = [
  'newest',
  'oldest',
  'alphabetical',
  'reverseAlphabetical',
] as const;
export type GalleryArtSort = (typeof GALLERY_ART_SORTS)[number];
export const GALLERY_DEFAULT_ART_SORT: GalleryArtSort = 'newest';
export const GALLERY_TAG_SORTS = ['mostUsed', 'az', 'za'] as const;
export type GalleryTagSort = (typeof GALLERY_TAG_SORTS)[number];
export const GALLERY_TAG_PANEL_COLLAPSED_LIMIT = 24;
export const GALLERY_TAG_SKELETON_WIDTHS = [
  96, 72, 110, 64, 88, 120, 70, 92, 60, 104, 80, 66,
];
export const GALLERY_UNIFORM_COLUMNS = {
  minColumnWidth: 200,
  gap: 10,
  minColumns: 2,
};
export const GALLERY_SKELETON_TILE_COUNT = 5;
export const GALLERY_SKELETON_TILE_ASPECTS = [0.8, 1.2, 0.7, 1, 0.9];

export const GALLERY_TAG_PANEL_QUERY = '(min-width: 1024px)';
